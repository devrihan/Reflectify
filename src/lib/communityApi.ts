export class CommunityError extends Error {
  constructor(
    message: string,
    readonly crisis: boolean
  ) {
    super(message);
  }
}

export async function community<T = object>(action: string, details: object = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/community', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...details }),
    });
  } catch {
    throw new CommunityError('The community could not be reached. Check your connection.', false);
  }
  const data = (await response.json().catch(() => ({}))) as T & { error?: string; crisis?: boolean };
  if (!response.ok) throw new CommunityError(data.error ?? 'The community is unavailable right now.', data.crisis === true);
  return data;
}

export function ago(iso: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
