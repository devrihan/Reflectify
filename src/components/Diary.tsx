import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Lightbulb, Plus, Search, Trash2 } from 'lucide-react';
import { mentionsCrisis } from '../lib/crisis';
import { dayKey, diaryAsText, entryDay, fromDayKey, longDate, monthDays, newEntry, withMood } from '../lib/diary';
import { DIARY_FONTS, savedFont, saveFont } from '../lib/diaryFonts';
import { moodFor } from '../lib/mood';
import type { Note } from '../lib/vault';
import { useVault } from '../lib/vault-context';
import MoodPicker from './MoodPicker';
import { UnlockCard, VaultControls } from './VaultLock';

const PROMPTS = [
  'What is taking up the most space in my mind?',
  'One small thing that went okay today',
  'What I would say to a friend who felt this way',
  'What I need more of this week, and less of',
  'Where I feel this in my body',
  'What is in my control here, and what is not',
  'Someone who made me feel supported',
  'What can wait until tomorrow',
];

const parseTags = (text: string) => [
  ...new Set(text.split(',').map((tag) => tag.trim().replace(/^#/, '').toLowerCase()).filter(Boolean)),
];

function Calendar({ day, onPick }: { day: string; onPick: (day: string) => void }) {
  const { data } = useVault();
  const today = dayKey(new Date());
  const [shown, setShown] = useState(day.slice(0, 7));
  useEffect(() => setShown(day.slice(0, 7)), [day]);
  const [year, month] = shown.split('-').map(Number);
  const move = (by: number) => setShown(dayKey(new Date(year, month - 1 + by, 1)).slice(0, 7));
  const moods = new Map(data.moods.map((mood) => [mood.date, mood.score]));
  const written = new Set(data.notes.map(entryDay));

  return (
    <div className="rounded-3xl bg-surface p-5">
      <div className="mb-2 flex items-center justify-between">
        <button onClick={() => move(-1)} aria-label="Previous month" className="rounded-full p-2 hover:bg-ground">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h2 className="font-bold" aria-live="polite">
          {new Date(year, month - 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </h2>
        <button
          onClick={() => move(1)}
          disabled={shown >= today.slice(0, 7)}
          aria-label="Next month"
          className="rounded-full p-2 hover:bg-ground disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((name) => (
          <span key={name} aria-hidden="true" className="text-soft">
            {name}
          </span>
        ))}
        {monthDays(year, month - 1).map((key, index) => {
          if (!key) return <span key={index} />;
          const mood = moodFor(moods.get(key));
          return (
            <button
              key={key}
              onClick={() => onPick(key)}
              disabled={key > today}
              aria-current={key === today ? 'date' : undefined}
              aria-pressed={key === day}
              aria-label={[longDate(key), mood?.name, written.has(key) && 'has writing'].filter(Boolean).join(', ')}
              className={`relative aspect-square rounded-lg disabled:opacity-35 aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-surface ${
                mood ? '' : 'enabled:hover:bg-ground'
              } ${key === today ? 'font-bold' : ''}`}
              style={mood && { background: mood.color, color: mood.ink }}
            >
              {Number(key.slice(8))}
              {written.has(key) && (
                <span className="absolute bottom-1 left-1/2 h-1 w-3 -translate-x-1/2 rounded-full bg-current" />
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-sm text-soft">Darker days felt harder. A line means you wrote.</p>
    </div>
  );
}

function Entry({ note, onChange, onDelete }: { note: Note; onChange: (change: Partial<Note>) => void; onDelete: () => void }) {
  const [deleting, setDeleting] = useState(false);
  const [tags, setTags] = useState((note.tags ?? []).join(', '));
  const text = useRef<HTMLTextAreaElement>(null);

  // Grow with the writing, so the page scrolls instead of a box inside it.
  useEffect(() => {
    const area = text.current;
    if (!area) return;
    const fit = () => {
      area.style.height = 'auto';
      area.style.height = `${area.scrollHeight}px`;
    };
    fit();
    const observer = new ResizeObserver(([entry]) => {
      const width = String(Math.round(entry.contentRect.width));
      if (area.dataset.width !== width) {
        area.dataset.width = width;
        fit();
      }
    });
    observer.observe(area);
    // A diary font can arrive after the page is drawn and change the height.
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [note.content]);

  return (
    <article className="pb-8">
      <div className="flex items-baseline gap-3">
        <input
          value={note.title ?? ''}
          onChange={(event) => onChange({ title: event.target.value })}
          aria-label="Title"
          placeholder="Title, if you like"
          className="min-w-0 flex-1 rounded bg-transparent text-[1.6em] font-bold leading-tight placeholder-soft"
        />
        {note.time && <span className="shrink-0 font-sans text-sm text-soft">{note.time}</span>}
      </div>
      <textarea
        ref={text}
        value={note.content}
        onChange={(event) => onChange({ content: event.target.value })}
        aria-label="Diary entry"
        placeholder="Dear diary…"
        rows={5}
        className="mt-3 block min-h-[12rem] w-full resize-none overflow-hidden bg-transparent leading-[1.75] placeholder-soft"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3 font-sans text-sm">
        <input
          value={tags}
          onChange={(event) => {
            setTags(event.target.value);
            onChange({ tags: parseTags(event.target.value) });
          }}
          aria-label="Tags, separated by commas"
          placeholder="Tags: family, work…"
          className="min-w-0 flex-1 rounded bg-transparent placeholder-soft"
        />
        {deleting ? (
          <span className="flex gap-3">
            Delete this entry?
            <button onClick={onDelete} className="font-medium text-help underline">
              Delete
            </button>
            <button onClick={() => setDeleting(false)} className="underline">
              Keep
            </button>
          </span>
        ) : (
          <button onClick={() => setDeleting(true)} aria-label="Delete entry" className="p-1 text-soft hover:text-help">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
}

export default function Diary({ onCrisis }: { onCrisis: () => void }) {
  const { status, data, saveError, update } = useVault();
  const today = dayKey(new Date());
  const [day, setDay] = useState(today);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  // Entries that already brought up the helplines, so typing on does not repeat it.
  const [font, setFont] = useState(savedFont);
  const flagged = useRef(new Set<string>());

  if (status === 'locked') {
    return (
      <div className="page py-14">
        <h1 className="title text-center">Your diary</h1>
        <UnlockCard />
      </div>
    );
  }

  const entries = data.notes.filter((note) => entryDay(note) === day).reverse();
  const mood = data.moods.find((entry) => entry.date === day);

  const add = (fields: Partial<Note> = {}) =>
    update((current) => ({ ...current, notes: [newEntry(day, fields), ...current.notes] }));

  const change = (id: string, fields: Partial<Note>) => {
    update((current) => ({
      ...current,
      notes: current.notes.map((note) => (note.id === id ? { ...note, ...fields } : note)),
    }));
    // Checked on this device only; the diary is not sent anywhere.
    if (fields.content && !flagged.current.has(id) && mentionsCrisis(fields.content)) {
      flagged.current.add(id);
      onCrisis();
    }
  };

  const prompt = () => {
    const title = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
    const blank = entries.find((note) => !note.content.trim());
    if (blank) change(blank.id, { title });
    else add({ title });
  };

  const download = () => {
    const text = diaryAsText(data, (score) => moodFor(score)?.name ?? '');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `reflectify-diary-${today}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const shiftDay = (by: number) => {
    const date = fromDayKey(day);
    setDay(dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + by)));
  };

  const allTags = [...new Set(data.notes.flatMap((note) => note.tags ?? []))].sort();
  const activeTag = tag && allTags.includes(tag) ? tag : null;
  const needle = query.trim().toLowerCase();
  const undated = data.notes.filter((note) => !entryDay(note));
  const found =
    needle || activeTag
      ? data.notes.filter(
          (note) =>
            (!activeTag || note.tags?.includes(activeTag)) &&
            (!needle || `${note.title ?? ''} ${note.content} ${(note.tags ?? []).join(' ')}`.toLowerCase().includes(needle))
        )
      : null;

  return (
    <div className="page py-10">
      <h1 className="title mb-10">Your diary</h1>
      <div className="grid items-start gap-8 lg:grid-cols-[20rem_1fr]">
        <aside className="order-2 space-y-8 lg:order-1">
          <Calendar day={day} onPick={setDay} />
          <div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-soft" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search your diary"
                placeholder="Search your diary"
                className="field w-full pl-9"
              />
            </div>
            {allTags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {allTags.map((name) => (
                  <button key={name} onClick={() => setTag(activeTag === name ? null : name)} aria-pressed={activeTag === name} className="chip">
                    {name}
                  </button>
                ))}
              </div>
            )}
            {found && (
              <ul className="mt-3 max-h-80 space-y-1 overflow-y-auto">
                {found.map((note) => {
                  const key = entryDay(note);
                  return (
                    <li key={note.id}>
                      <button
                        onClick={() => key && setDay(key)}
                        disabled={!key}
                        className="w-full rounded-lg px-3 py-2 text-left enabled:hover:bg-surface"
                      >
                        <span className="block text-sm text-soft">{key ? longDate(key) : 'No date'}</span>
                        <span className="line-clamp-2">{note.title || note.content || 'Empty entry'}</span>
                      </button>
                    </li>
                  );
                })}
                {!found.length && <li className="px-3 py-2 text-soft">Nothing matches.</li>}
              </ul>
            )}
          </div>
          {undated.length > 0 && (
            <div>
              <h2 className="font-bold">Older notes without a date</h2>
              {undated.map((note) => (
                <div key={note.id} className="mt-2 rounded-lg bg-surface p-3">
                  <p className="whitespace-pre-wrap break-words">{note.content}</p>
                  <button onClick={() => change(note.id, { date: day })} className="link text-sm">
                    Move to the open page
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="space-y-3">
            <p className="text-sm text-soft">
              {status === 'unlocked'
                ? 'Encrypted and kept only on this device. It locks when you close or reload.'
                : 'Kept only on this device, not encrypted. Add a PIN if anyone else uses it.'}
            </p>
            <VaultControls />
            {data.notes.length + data.moods.length > 0 && (
              <button onClick={download} className="link inline-flex items-center gap-2 text-sm">
                <Download className="h-4 w-4" /> Download as a text file (not encrypted)
              </button>
            )}
          </div>
        </aside>

        <section
          aria-label={longDate(day)}
          className="order-1 min-h-[36rem] overflow-hidden rounded-3xl bg-surface lg:order-2"
        >
          <header className="flex flex-wrap items-center justify-between gap-3 bg-violet px-5 py-4 sm:px-10">
            <div className="flex items-center gap-1">
              <button onClick={() => shiftDay(-1)} aria-label="Previous day" className="-ml-2 rounded-full p-2 hover:bg-ground">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <h2 className="text-xl sm:text-2xl">{longDate(day)}</h2>
              <button
                onClick={() => shiftDay(1)}
                disabled={day >= today}
                aria-label="Next day"
                className="rounded-full p-2 hover:bg-ground disabled:opacity-30"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            <MoodPicker compact value={mood?.score} onChange={(score) => update((current) => withMood(current, day, { score }))} />
          </header>

          <div role="group" aria-label="Diary font" className="flex flex-wrap gap-2 border-b border-line px-5 py-3 sm:px-10">
            {DIARY_FONTS.map((option) => (
              <button
                key={option.id}
                onClick={() => {
                  setFont(option);
                  saveFont(option.id);
                }}
                aria-pressed={font === option}
                className="chip"
                style={{ fontFamily: option.family }}
              >
                {option.name}
              </button>
            ))}
          </div>

          <div className="px-5 pb-6 pt-8 sm:px-10">
            <div style={{ fontFamily: font.family, fontSize: font.size }}>
            {entries.map((note) => (
              <Entry
                key={`${note.id}-${font.id}`}
                note={note}
                onChange={(fields) => change(note.id, fields)}
                onDelete={() => update((current) => ({ ...current, notes: current.notes.filter((item) => item.id !== note.id) }))}
              />
            ))}
            {!entries.length && (
              <p className="min-h-[14rem] text-soft">
                {day === today ? "Today's page is blank. Write as much or as little as you want." : 'Nothing written on this day.'}
              </p>
            )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button onClick={() => add()} className={`btn ${entries.length ? 'btn-quiet' : 'btn-primary'}`}>
                <Plus className="h-4 w-4" /> {entries.length ? 'Add another entry' : 'Start writing'}
              </button>
              <button onClick={prompt} className="btn btn-quiet">
                <Lightbulb className="h-4 w-4" /> Give me a prompt
              </button>
              <p role="status" className={`ml-auto text-sm ${saveError ? 'text-help' : 'text-soft'}`}>
                {saveError ?? (entries.length ? 'Saves as you write' : '')}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
