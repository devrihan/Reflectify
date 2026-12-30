import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Keyboard, Mic, MicOff, PhoneOff, Send, Sparkles } from 'lucide-react';
import { useLiveSession } from '../hooks/useLiveSession';
import { dayKey, newEntry } from '../lib/diary';
import { useVault } from '../lib/vault-context';

const CONSENT_KEY = 'reflectify-consent';
const PAID_TIER = import.meta.env.VITE_GEMINI_PAID_TIER === 'true';
// Tied to the notice shown, so changing the tier asks again.
const CONSENT_VERSION = PAID_TIER ? 'paid-1' : 'free-1';

/** Shown when a session can't start, for example when the daily limit is used up. */
const EXAMPLE = [
  { you: true, text: "I have so much to do that I can't start any of it." },
  { you: false, text: 'That sounds exhausting. When you picture the pile, which part feels heaviest?' },
  { you: true, text: "The report. It's due Friday and I keep avoiding it." },
  { you: false, text: 'Avoiding something that feels too big is very human. What would the first five minutes of it look like?' },
  { you: true, text: 'Maybe just writing the headings.' },
  { you: false, text: 'Then headings are enough for today. How does it feel to make it that small?' },
];

interface Props {
  onCrisis: () => void;
  onTalkingChange: (talking: boolean) => void;
}

export default function Assistant({ onCrisis, onTalkingChange }: Props) {
  const live = useLiveSession(onCrisis);
  const vault = useVault();
  const [consented, setConsented] = useState(() => localStorage.getItem(CONSENT_KEY) === CONSENT_VERSION);
  const [draft, setDraft] = useState('');
  const [summary, setSummary] = useState<'idle' | 'working' | 'saved'>('idle');
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcript.current?.scrollTo({ top: transcript.current.scrollHeight });
  }, [live.messages]);

  useEffect(() => onTalkingChange(live.status !== 'idle'), [live.status, onTalkingChange]);

  const accept = () => {
    localStorage.setItem(CONSENT_KEY, CONSENT_VERSION);
    setConsented(true);
  };

  const start = (withMic: boolean) => {
    setSummary('idle');
    setSummaryError(null);
    void live.start(withMic);
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    live.sendText(text);
    setDraft('');
  };

  const saveSummary = async () => {
    setSummary('working');
    setSummaryError(null);
    try {
      const response = await fetch('/api/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: live.messages
            .map(({ role, text }) => `${role === 'user' ? 'You' : 'Reflectify'}: ${text.trim()}`)
            .join('\n'),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as { summary?: string; error?: string };
      if (!response.ok || !body.summary) throw new Error(body.error ?? 'Could not write the summary.');
      const content = body.summary;
      vault.update((data) => ({
        ...data,
        notes: [
          newEntry(dayKey(new Date()), { title: 'What we talked about', content, tags: ['conversation'] }),
          ...data.notes,
        ],
      }));
      setSummary('saved');
    } catch (error) {
      setSummary('idle');
      setSummaryError(error instanceof Error ? error.message : 'Could not write the summary.');
    }
  };

  const active = live.status === 'live';
  // A blocked microphone is not an outage: typing still works.
  const unavailable = live.status === 'idle' && !!live.notice && !/microphone/i.test(live.notice);
  const canSummarise = live.status === 'idle' && live.messages.some((message) => message.role === 'user');
  const state =
    live.status === 'connecting'
      ? 'Connecting…'
      : !active
        ? 'Ready when you are'
        : live.speaking
          ? 'Speaking…'
          : !live.usingMic
            ? 'Type a message below'
            : live.muted
              ? 'Microphone muted'
              : live.hearing
                ? 'I can hear you…'
                : 'Listening…';

  if (!consented) {
    return (
      <div className="page grid gap-10 py-14 lg:grid-cols-2">
        <h1 className="title">Talk it through</h1>
        <div className="rounded-3xl bg-surface p-6 sm:p-8">
          <h2 className="text-2xl">Before you start</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5">
            <li>This is an AI, not a therapist or a doctor. It can be wrong.</li>
            <li>It is for adults aged 18 and over.</li>
            <li>Your voice and messages are sent to Google's Gemini service to create replies.</li>
            {PAID_TIER ? (
              <li>Google does not use them to improve its products.</li>
            ) : (
              <li>
                <strong>
                  This version uses Google's free tier: Google may use conversations to improve its products, and people
                  may review them.
                </strong>{' '}
                Please don't share names, health details or anything you want kept private.
              </li>
            )}
            <li>Conversations aren't saved here unless you choose to save a summary. Your diary is never sent.</li>
          </ul>
          <button onClick={accept} className="btn btn-primary mt-6">
            I'm 18 or over and I understand
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page grid gap-4 py-8 lg:h-[calc(100dvh-4rem)] lg:min-h-[38rem] lg:grid-cols-[2fr_3fr]">
      <section className="on-dark flex flex-col items-center justify-between gap-8 rounded-3xl bg-accent p-6 text-center text-white sm:p-10">
        <h1 className="text-4xl leading-none sm:text-5xl">Talk it through</h1>
        <div>
          <div aria-hidden="true" className="relative mx-auto h-36 w-36 lg:h-52 lg:w-52">
            {live.speaking && <span className="ring-speaking absolute inset-0 rounded-full bg-violet" />}
            <svg
              viewBox="0 0 200 200"
              className={`absolute inset-0 transition-opacity duration-700 ${active && !live.muted ? '' : 'opacity-60'}`}
            >
              <circle cx="100" cy="100" r="100" fill="#a192ff" />
              <g fill="none" stroke="#1b0c8f" strokeWidth="1.5">
                {Array.from({ length: 9 }, (_, index) => (
                  <ellipse key={index} cx="100" cy="100" rx="84" ry={12 + index * 9} transform={`rotate(${-30 + index * 8} 100 100)`} />
                ))}
              </g>
            </svg>
          </div>
          <p role="status" className="mt-6 text-xl">
            {state}
          </p>
        </div>
        {live.status === 'idle' ? (
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => start(true)} className="btn btn-primary">
              <Mic className="h-4 w-4" /> Start talking
            </button>
            <button onClick={() => start(false)} className="btn btn-quiet">
              <Keyboard className="h-4 w-4" /> Type instead
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-3">
            {active && live.usingMic && (
              <button onClick={() => live.setMuted(!live.muted)} aria-pressed={live.muted} className="btn btn-quiet">
                {live.muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {live.muted ? 'Unmute' : 'Mute'}
              </button>
            )}
            <button onClick={live.stop} className="btn btn-quiet">
              <PhoneOff className="h-4 w-4" /> {active ? 'End session' : 'Cancel'}
            </button>
          </div>
        )}
      </section>

      <section aria-label="Conversation" className="flex min-h-[26rem] flex-col rounded-3xl bg-surface p-5 sm:p-7 lg:min-h-0">
        {live.messages.length > 0 ? (
          <div
            ref={transcript}
            role="log"
            tabIndex={0}
            aria-label="Messages"
            className="max-h-[55vh] min-h-0 flex-1 space-y-3 overflow-y-auto lg:max-h-none"
          >
            {live.messages.map((message) => (
              <div key={message.id} className={message.role === 'user' ? 'text-right' : ''}>
                <span className="sr-only">{message.role === 'user' ? 'You: ' : 'Reflectify: '}</span>
                <p
                  className={`inline-block max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-left ${
                    message.role === 'user' ? 'bg-ground' : 'bg-accent text-white'
                  }`}
                >
                  {message.text.trim()}
                </p>
              </div>
            ))}
          </div>
        ) : unavailable ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <h2 className="text-2xl">An example conversation</h2>
            <div className="mt-4 space-y-3">
              {EXAMPLE.map(({ you, text }) => (
                <div key={text} className={you ? 'text-right' : ''}>
                  <span className="sr-only">{you ? 'You: ' : 'Reflectify: '}</span>
                  <p className={`inline-block max-w-[85%] rounded-2xl px-4 py-2.5 text-left ${you ? 'bg-ground' : 'bg-accent text-white'}`}>
                    {text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col justify-center">
            <p className="text-3xl font-semibold leading-tight tracking-tight">Not sure how to begin?</p>
            <p className="mt-3 text-lg text-soft">
              "I've had a lot on my mind." "I can't sleep." "I just want someone to listen." Any of those is enough.
            </p>
          </div>
        )}

        {active && live.usingMic && live.silent && (
          <div role="alert" className="mt-4 rounded-2xl bg-ground p-4">
            <p className="font-medium">No sound is coming from your microphone yet.</p>
            <p className="mt-1">
              If you've been speaking, it may be muted on your headset or in your computer's sound settings. You can also pick
              another one:
            </p>
            <select
              value={live.microphone}
              onChange={(event) => void live.chooseMicrophone(event.target.value)}
              aria-label="Microphone"
              className="field mt-3 w-full max-w-md py-2"
            >
              {live.microphones.map((device, index) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Microphone ${index + 1}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {live.notice && (
          <p role="alert" className="mt-4 rounded-2xl bg-ground p-4">
            {live.notice}
          </p>
        )}

        {active && (
          <form onSubmit={send} className="mt-4 flex gap-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-label="Message"
              placeholder="Type a message…"
              className="field min-w-0 flex-1"
            />
            <button type="submit" disabled={!draft.trim()} aria-label="Send" className="btn btn-primary">
              <Send className="h-4 w-4" />
            </button>
          </form>
        )}

        {canSummarise && (
          <div className="mt-4">
            {summary === 'saved' ? (
              <p role="status">
                Summary saved to{' '}
                <a href="#diary" className="link">
                  today's diary page
                </a>
                .
              </p>
            ) : vault.status === 'locked' ? (
              <p className="text-soft">Unlock your diary to save a summary of this conversation.</p>
            ) : (
              <button onClick={saveSummary} disabled={summary === 'working'} className="btn btn-quiet">
                <Sparkles className="h-4 w-4" />
                {summary === 'working' ? 'Writing summary…' : 'Save a summary to my diary'}
              </button>
            )}
            {summaryError && (
              <p role="alert" className="mt-2 text-help">
                {summaryError}
              </p>
            )}
          </div>
        )}

        <p className="mt-4 text-sm text-soft">
          AI companion, not medical care. {!PAID_TIER && 'Google may review conversations, so keep private details out. '}
          <button onClick={onCrisis} className="link">
            Need urgent help?
          </button>
        </p>
      </section>
    </div>
  );
}
