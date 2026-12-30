import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Globe, LocateFixed, MapPin, Phone } from 'lucide-react';
import { blur, findNearby, findTown, type Place, type Point } from '../lib/places';

const RADIUS_KM = 25;

const ONLINE = [
  {
    name: 'iCALL',
    place: 'India',
    about: 'Free counselling by phone, email and chat from trained counsellors, run by the Tata Institute of Social Sciences.',
    href: 'https://icallhelpline.org/',
  },
  {
    name: 'iCALL’s trusted professionals list',
    place: 'India',
    about: 'Therapists across India recommended by the people who saw them.',
    href: 'https://dub.icallhelpline.org/crowdsource-list/',
  },
  {
    name: 'Tele-MANAS',
    place: 'India',
    about: 'The government’s free 24/7 service. Call 14416 to speak to a counsellor.',
    href: 'https://telemanas.mohfw.gov.in/',
  },
  {
    name: 'Amaha',
    place: 'India',
    about: 'Paid online sessions with therapists and psychiatrists.',
    href: 'https://www.amahahealth.com/',
  },
  {
    name: 'Psychology Today directory',
    place: 'Worldwide',
    about: 'Search by country, language, price and what you want help with. Many offer online sessions.',
    href: 'https://www.psychologytoday.com/intl/counsellors',
  },
];

const mapsLink = (place: Place) =>
  `https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lon}#map=17/${place.lat}/${place.lon}`;

export default function Therapists() {
  const [tab, setTab] = useState<'nearby' | 'online'>('nearby');
  const [town, setTown] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<{ label: string; places: Place[] } | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const search = async (locate: (signal: AbortSignal) => Promise<Point & { label: string }>) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError(null);
    setFound(null);
    setStatus('Finding your area…');
    try {
      const point = await locate(controller.signal);
      if (controller.signal.aborted) return;
      setStatus('Looking for therapists…');
      const places = await findNearby(blur(point), RADIUS_KM, controller.signal);
      if (!controller.signal.aborted) setFound({ label: point.label, places });
    } catch (problem) {
      if (controller.signal.aborted) return;
      setError(problem instanceof Error && problem.name === 'Error' ? problem.message : 'The search did not work. Check your connection and try again.');
    }
    if (request.current === controller) setStatus(null);
  };

  const useMyLocation = () =>
    search(
      () =>
        new Promise((resolve, reject) => {
          if (!navigator.geolocation) return reject(new Error('This browser cannot share a location. Type your city instead.'));
          navigator.geolocation.getCurrentPosition(
            ({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude, label: 'you' }),
            (problem) =>
              reject(
                new Error(
                  problem.code === problem.PERMISSION_DENIED
                    ? 'Location is turned off for this site. Type your city instead.'
                    : 'Your location could not be found. Type your city instead.'
                )
              ),
            { timeout: 15000, maximumAge: 600000 }
          );
        })
    );

  const byTown = (event: FormEvent) => {
    event.preventDefault();
    if (town.trim()) void search((signal) => findTown(town.trim(), signal));
  };

  return (
    <>
      <header className="on-dark bg-accent text-white">
        <div className="page py-14">
          <h1 className="title max-w-4xl">Find someone to talk to</h1>
          <p className="mt-5 max-w-xl text-lg text-white/85">In person near you, or online from wherever you are.</p>
          <div className="mt-8 flex gap-2">
            {(['nearby', 'online'] as const).map((name) => (
              <button key={name} onClick={() => setTab(name)} aria-pressed={tab === name} className={`btn ${tab === name ? 'btn-primary' : 'btn-quiet'}`}>
                {name === 'nearby' ? 'Near me' : 'Online'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="page grid gap-12 py-12 lg:grid-cols-[2fr_1fr]">
        {tab === 'nearby' ? (
          <section aria-label="Near me" className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={useMyLocation} disabled={!!status} className="btn btn-primary">
                <LocateFixed className="h-4 w-4" /> Use my location
              </button>
              <span className="text-soft">or</span>
              <form onSubmit={byTown} className="flex min-w-0 flex-1 basis-64 gap-2">
                <input
                  value={town}
                  onChange={(event) => setTown(event.target.value)}
                  aria-label="City or area"
                  placeholder="City or area"
                  className="field min-w-0 flex-1"
                />
                <button type="submit" disabled={!!status || !town.trim()} className="btn btn-quiet">
                  Search
                </button>
              </form>
            </div>
            <p className="mt-3 text-sm text-soft">
              Your area, rounded to about 1 km, or the city you type is sent to OpenStreetMap to search. Reflectify doesn't keep it.
            </p>
            <div aria-live="polite" className="mt-8">
              {status && <p>{status}</p>}
              {error && <p className="font-medium text-help">{error}</p>}
              {found && (
                <>
                  <h2 className="text-3xl">
                    {found.places.length
                      ? `${found.places.length} within ${RADIUS_KM} km of ${found.label}`
                      : `Nothing listed within ${RADIUS_KM} km of ${found.label}`}
                  </h2>
                  <p className="mt-2 text-soft">
                    Volunteers keep this map up to date, so some places are missing or have moved. Call before you go.{' '}
                    <a href="https://www.google.com/maps/search/therapist+near+me" target="_blank" rel="noopener noreferrer" className="link">
                      Search Google Maps too
                    </a>
                  </p>
                  <ul className="mt-6 divide-y divide-line border-y border-line">
                    {found.places.map((place) => (
                      <li key={place.id} className="py-5">
                        <div className="flex items-baseline justify-between gap-4">
                          <h3 className="text-xl">{place.name}</h3>
                          <span className="shrink-0 text-soft">{place.km < 1 ? 'Under 1' : Math.round(place.km)} km</span>
                        </div>
                        <p className="text-soft">
                          {place.kind}
                          {place.address && `, ${place.address}`}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                          {place.phone && (
                            <a href={`tel:${place.phone.replace(/[^\d+]/g, '')}`} className="link inline-flex items-center gap-1.5">
                              <Phone className="h-4 w-4" /> {place.phone}
                            </a>
                          )}
                          {place.website && (
                            <a href={place.website} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1.5">
                              <Globe className="h-4 w-4" /> Website
                            </a>
                          )}
                          <a href={mapsLink(place)} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1.5">
                            <MapPin className="h-4 w-4" /> Map
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-sm text-soft">
                    Map data ©{' '}
                    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="link">
                      OpenStreetMap contributors
                    </a>
                  </p>
                </>
              )}
            </div>
          </section>
        ) : (
          <section aria-label="Online">
            <ul className="divide-y divide-line border-y border-line">
              {ONLINE.map((service) => (
                <li key={service.name} className="grid gap-3 py-6 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div>
                    <h2 className="text-2xl">{service.name}</h2>
                    <p className="mt-1">{service.about}</p>
                    <p className="mt-1 text-soft">{service.place}</p>
                  </div>
                  <a href={service.href} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${service.name}`} className="btn btn-quiet justify-self-start">
                    Visit site
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <aside className="self-start rounded-3xl bg-violet p-6">
          <h2 className="text-2xl">Before you book</h2>
          <p className="mt-3">Reflectify doesn't check or get paid by anyone listed here. In India you can ask for:</p>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              <strong>Clinical psychologists:</strong> their{' '}
              <a href="https://rehabcouncil.nic.in/" target="_blank" rel="noopener noreferrer" className="link">
                Rehabilitation Council of India
              </a>{' '}
              registration number
            </li>
            <li>
              <strong>Psychiatrists:</strong> their medical council registration number
            </li>
          </ul>
          <a href="#read/first-therapy-session" className="link mt-5 inline-block">
            What happens in a first session
          </a>
          <p className="mt-5 border-t border-ink/25 pt-5">
            Need someone now?{' '}
            <a href="#help" className="link font-medium">
              See helplines
            </a>
          </p>
        </aside>
      </div>
    </>
  );
}
