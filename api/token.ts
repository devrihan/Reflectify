import { callGemini, guard, json, liveSetup, upstreamError } from './_gemini.js';

/** Mints a short-lived, single-use token so the browser can open a voice session. */
export async function POST(request: Request): Promise<Response> {
  const blocked = guard(request);
  if (blocked) return blocked;
  try {
    const now = Date.now();
    const response = await callGemini('auth_tokens', {
      uses: 1,
      expireTime: new Date(now + 30 * 60_000).toISOString(),
      newSessionExpireTime: new Date(now + 60_000).toISOString(),
      bidiGenerateContentSetup: liveSetup(),
    });
    if (!response.ok) return await upstreamError(response);
    const { name } = (await response.json()) as { name?: string };
    if (!name) return json({ error: 'The assistant is unavailable right now.' }, 502);
    return json({ token: name });
  } catch (error) {
    console.error('Token request failed', error);
    return json({ error: 'Could not reach Google. Please try again.' }, 502);
  }
}
