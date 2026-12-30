import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ARTICLES } from '../lib/articles';
import { dayKey, entryDay, longDate, withMood } from '../lib/diary';
import { FEELINGS } from '../lib/mood';
import { useVault } from '../lib/vault-context';
import ArticleCard from './ArticleCard';
import ExerciseTiles from './ExerciseTiles';
import MoodChart from './MoodChart';
import MoodPicker from './MoodPicker';
import { UnlockCard } from './VaultLock';

// What is offered depends on the check-in, most useful first.
const NEXT: Record<number, { text: string; steps: { label: string; href: string }[] }> = {
  1: {
    text: "That sounds really hard. You don't have to sort anything out right now.",
    steps: [
      { label: 'Reach a real person', href: '#help' },
      { label: 'Slow my breathing', href: '#exercises/anxiety' },
      { label: 'Talk it through', href: '#talk' },
    ],
  },
  2: {
    text: 'Low days happen. One small, kind thing is enough.',
    steps: [
      { label: 'Talk it through', href: '#talk' },
      { label: 'Write it out', href: '#diary' },
    ],
  },
  3: {
    text: 'Okay counts. Putting the day into words can make it clearer.',
    steps: [
      { label: 'Write about today', href: '#diary' },
      { label: 'Do an exercise', href: '#exercises' },
    ],
  },
  4: { text: 'Good to hear. What helped is worth remembering.', steps: [{ label: 'Write what helped', href: '#diary' }] },
  5: { text: 'Lovely. Save some of it for a harder day.', steps: [{ label: 'Write it down', href: '#diary' }] },
};

const NEEDS = [
  { text: 'Help me feel in control', href: '#exercises/anxiety' },
  { text: "I can't switch off at night", href: '#exercises/sleep' },
  { text: 'I want to see a professional', href: '#therapists' },
  { text: 'I want to feel less alone', href: '#community' },
];

export default function Home() {
  const { status, data, update, saveError } = useVault();
  const [days, setDays] = useState(14);
  const today = dayKey(new Date());
  const mood = data.moods.find((entry) => entry.date === today);
  const next = mood && NEXT[mood.score];
  const latest = data.notes.find((note) => entryDay(note) && note.content.trim());

  return (
    <>
      <section className="on-dark relative overflow-hidden bg-accent text-white">
        <svg viewBox="0 0 800 800" fill="none" stroke="#a192ff" aria-hidden="true" className="absolute -right-40 -top-32 h-[56rem] w-[56rem] opacity-30">
          {Array.from({ length: 13 }, (_, i) => (
            <ellipse key={i} cx="400" cy="400" rx="380" ry={30 + i * 29} transform={`rotate(${-35 + i * 5} 400 400)`} />
          ))}
        </svg>
        <div className="page relative grid items-end gap-12 pb-14 pt-16 lg:grid-cols-[1.15fr_1fr] lg:pb-20 lg:pt-28">
          <div>
            <h1 className="text-6xl leading-[0.9] sm:text-8xl">Your mind, in good company.</h1>
            <p className="mt-6 max-w-md text-lg text-white/85">
              Talk, write, breathe, or find a professional. Start wherever feels easiest today.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#talk" className="btn btn-primary">
                Start talking
              </a>
              <a href="#diary" className="btn btn-quiet">
                Open my diary
              </a>
            </div>
          </div>
          <div className="rounded-3xl bg-violet p-5 text-ink sm:p-7">
            <h2 className="text-3xl leading-none">How are you today?</h2>
            {status === 'locked' ? (
              <UnlockCard />
            ) : (
              <>
                <div className="mt-5">
                  <MoodPicker value={mood?.score} onChange={(score) => update((current) => withMood(current, today, { score }))} />
                </div>
                {mood && next && (
                  <div className="mt-5 border-t border-ink/25 pt-5">
                    <p className="text-lg font-medium leading-snug">{next.text}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {next.steps.map((step, index) => (
                        <a
                          key={step.label}
                          href={step.href}
                          className={`btn py-2 ${index ? 'border border-ink/50 hover:border-ink' : 'bg-accent text-white hover:bg-ink'}`}
                        >
                          {step.label}
                        </a>
                      ))}
                    </div>
                    <p className="mb-2 mt-5 text-sm">Anything else you're feeling?</p>
                    <div className="flex flex-wrap gap-1.5">
                      {FEELINGS.map((feeling) => {
                        const on = mood.feelings.includes(feeling);
                        return (
                          <button
                            key={feeling}
                            aria-pressed={on}
                            className="chip"
                            onClick={() =>
                              update((current) =>
                                withMood(current, today, {
                                  feelings: on ? mood.feelings.filter((item) => item !== feeling) : [...mood.feelings, feeling],
                                })
                              )
                            }
                          >
                            {feeling}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {saveError && <p role="alert" className="mt-3 font-medium">{saveError}</p>}
              </>
            )}
          </div>
        </div>
      </section>

      <nav aria-label="What do you need?" className="bg-violet">
        <ul className="page grid lg:grid-cols-2 lg:gap-x-16">
          {NEEDS.map((need, index) => (
            <li key={need.text} className={`border-ink/25 ${index < NEEDS.length - 1 ? 'border-b' : ''} ${index === 2 ? 'lg:border-b-0' : ''}`}>
              <a href={need.href} className="group flex items-center justify-between gap-6 py-6">
                <span className="text-2xl font-semibold leading-none tracking-tight sm:text-4xl">{need.text}</span>
                <span className="shrink-0 rounded-full border border-ink p-2 transition-colors group-hover:bg-ink group-hover:text-white">
                  <ArrowRight className="h-5 w-5" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section className="page py-16 lg:py-24">
        <h2 className="mb-8 text-4xl sm:text-6xl">What would help right now?</h2>
        <ExerciseTiles />
      </section>

      {status !== 'locked' && (
        <section className="bg-surface">
          <div className="page grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-24">
            <div>
              <h2 className="text-4xl">Your diary</h2>
              {latest ? (
                <>
                  <p className="mt-6 text-soft">{longDate(entryDay(latest)!)}</p>
                  {latest.title && <p className="mt-1 text-2xl font-semibold">{latest.title}</p>}
                  <p className="mt-2 line-clamp-4 whitespace-pre-line text-lg">{latest.content}</p>
                </>
              ) : (
                <p className="mt-6 text-lg text-soft">Nothing written yet. One line about today is a fine place to start.</p>
              )}
              <a href="#diary" className="btn btn-primary mt-6">
                {latest ? 'Open my diary' : 'Write the first page'}
              </a>
            </div>
            <div>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-4xl">Your mood lately</h2>
                <div className="flex gap-2">
                  {[14, 30].map((count) => (
                    <button key={count} onClick={() => setDays(count)} aria-pressed={days === count} className="chip">
                      {count} days
                    </button>
                  ))}
                </div>
              </div>
              <MoodChart entries={data.moods} days={days} />
            </div>
          </div>
        </section>
      )}

      <section className="page py-16 lg:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl sm:text-6xl">Worth reading</h2>
          <a href="#read" className="link">
            All articles
          </a>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {ARTICLES.slice(0, 3).map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))}
        </div>
      </section>
    </>
  );
}
