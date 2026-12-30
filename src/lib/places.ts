export interface Point {
  lat: number;
  lon: number;
}

export interface Place extends Point {
  id: string;
  name: string;
  kind: string;
  address: string;
  phone: string | null;
  website: string | null;
  km: number;
}

interface Element {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: Point;
  tags?: Record<string, string>;
}

/** About 1 km precision: enough to search nearby without sharing an exact spot. */
export const blur = ({ lat, lon }: Point): Point => ({ lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 });

export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

function kindOf(tags: Record<string, string>): string {
  const speciality = tags['healthcare:speciality'] ?? '';
  if (tags.amenity === 'hospital' || tags.healthcare === 'hospital') return 'Hospital with mental health care';
  if (tags.healthcare === 'psychiatrist' || /psychiatry/.test(speciality)) return 'Psychiatry';
  return 'Therapy or counselling';
}

/** Map data is written by volunteers, so only plain web links are let through. */
function safeWebsite(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(/^https?:/i.test(value) ? value : `https://${value}`);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}

export function toPlaces(elements: Element[], from: Point): Place[] {
  const places = elements.flatMap((element) => {
    const tags = element.tags;
    const lat = element.lat ?? element.center?.lat;
    const lon = element.lon ?? element.center?.lon;
    if (!tags?.name || lat === undefined || lon === undefined) return [];
    const address =
      tags['addr:full'] ??
      [
        [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' '),
        tags['addr:suburb'],
        tags['addr:city'],
      ]
        .filter(Boolean)
        .join(', ');
    return [
      {
        id: `${element.type}/${element.id}`,
        name: tags.name,
        kind: kindOf(tags),
        address,
        phone: (tags.phone ?? tags['contact:phone'] ?? '').split(';')[0].trim() || null,
        website: safeWebsite(tags.website ?? tags['contact:website']),
        lat,
        lon,
        km: distanceKm(from, { lat, lon }),
      },
    ];
  });
  return places.sort((a, b) => a.km - b.km);
}

export async function findNearby(point: Point, km: number, signal: AbortSignal): Promise<Place[]> {
  const around = `(around:${km * 1000},${point.lat},${point.lon})`;
  const query = `[out:json][timeout:20];(
nwr["healthcare"~"^(psychotherapist|psychologist|psychiatrist)$"]${around};
nwr["healthcare:speciality"~"psychiatry|psychotherapy|psychology"]${around};
nwr["office"="therapist"]${around};
);out center tags 100;`;
  let busy = false;
  for (const host of ['https://overpass-api.de', 'https://overpass.kumi.systems']) {
    try {
      const response = await fetch(`${host}/api/interpreter`, { method: 'POST', body: new URLSearchParams({ data: query }), signal });
      if (response.ok) return toPlaces(((await response.json()) as { elements: Element[] }).elements, point);
      busy = true;
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  throw new Error(busy ? 'The map service is busy. Please try again in a minute.' : 'The map service could not be reached.');
}

export async function findTown(name: string, signal: AbortSignal): Promise<Point & { label: string }> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${new URLSearchParams({ format: 'jsonv2', limit: '1', q: name })}`,
    { signal }
  );
  if (!response.ok) throw new Error('The map service is busy. Please try again in a minute.');
  const [match] = (await response.json()) as { lat: string; lon: string; display_name: string }[];
  if (!match) throw new Error('No place with that name was found. Try a nearby city.');
  return { lat: Number(match.lat), lon: Number(match.lon), label: match.display_name.split(',')[0] };
}
