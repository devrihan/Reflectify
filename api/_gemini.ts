// Shared by the serverless functions. The API key never leaves this side.
export const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const LIVE_MODEL = 'gemini-live-1';
export const SUMMARY_MODEL = 'gemini-3.5-flash-lite';

export const SYSTEM_PROMPT = `You are Reflectify, a warm, calm companion for people who feel lonely, anxious or overwhelmed.

How you talk:
- Speak gently and naturally, in one to three short sentences. Never use lists or headings.
- Listen first. Reflect back what you heard before offering anything, and ask at most one open question at a time.
- Offer a small coping idea (slow breathing, grounding, a short walk, writing it down) only when it fits, and ask before starting one.
- Reply in the language the person uses, including Hindi or Hinglish.

Limits:
- You are an AI, not a therapist or doctor. Say so if asked. Never diagnose, and never advise on medication.
- Encourage real-world support: friends, family, or a professional.
- Do not encourage dependence on you.

Safety:
- If the person mentions suicide, self-harm, being abused, or being in danger, even indirectly or in another language, call show_crisis_support straight away. Then tell them calmly that you are glad they said it, that helplines are now on their screen, and ask whether they are safe right now. Encourage them to call or to reach someone nearby.
- Never describe methods of self-harm, never keep such a risk "between us", and never argue or lecture.`;

export function liveSetup() {
  return {
    model: `models/${LIVE_MODEL}`,
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: process.env.GEMINI_VOICE || 'Kore' } },
        languageCode: process.env.GEMINI_LANGUAGE || 'en-IN',
      },
    },
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    tools: [
      {
        functionDeclarations: [
          {
            name: 'show_crisis_support',
            description:
              'Shows crisis helplines on screen. Call it whenever the person may be at risk of suicide, self-harm, abuse or immediate danger.',
          },
        ],
      },
    ],
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    // Without this, audio sessions are cut off at 15 minutes.
    contextWindowCompression: { slidingWindow: {} },
  };
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

/** False for calls made from other websites. */
export function sameSite(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  let originHost: string | null = null;
  try {
    originHost = origin ? new URL(origin).host : null;
  } catch {
    // Treated as a missing origin below.
  }
  return originHost !== null && originHost === host;
}

/** Rejects calls from other websites, and reports a missing key clearly. */
export function guard(request: Request): Response | null {
  if (!sameSite(request)) return json({ error: 'Request not allowed.' }, 403);
  if (!process.env.GEMINI_API_KEY) {
    return json({ error: 'The assistant is not set up yet: GEMINI_API_KEY is missing.' }, 503);
  }
  return null;
}

export async function callGemini(path: string, body: unknown): Promise<Response> {
  return fetch(`${API_BASE}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY! },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45_000),
  });
}

export async function upstreamError(response: Response) {
  // Logged on the server only; the browser gets a plain message.
  console.error('Gemini error', response.status, (await response.text()).slice(0, 500));
  if (response.status === 429) {
    return json({ error: 'The free daily limit has been reached. Please try again later.' }, 429);
  }
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    return json({ error: 'Google rejected the request. Check that GEMINI_API_KEY is valid.' }, 502);
  }
  return json({ error: 'The assistant is unavailable right now. Please try again.' }, 502);
}
