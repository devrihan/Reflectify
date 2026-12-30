import type { MoodEntry, Note, VaultData } from './vault';

export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Local midnight for a YYYY-MM-DD key. */
export function fromDayKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const longDate = (key: string) =>
  fromDayKey(key).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** The day an entry belongs to. Notes from older versions had no date of their own. */
export function entryDay(note: Note): string | null {
  if (note.date) return note.date;
  const time = /^\d{13}$/.test(note.id) ? Number(note.id) : Date.parse(note.timestamp);
  return Number.isNaN(time) ? null : dayKey(new Date(time));
}

/** The last `count` local days, oldest first, with that day's check-in if there is one. */
export function recentDays(entries: MoodEntry[], count: number, today = new Date()) {
  const byDate = new Map(entries.map((entry) => [entry.date, entry]));
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (count - 1 - index));
    return { date, entry: byDate.get(dayKey(date)) };
  });
}

/** Cells for a Monday-first month grid; null pads the first week. */
export function monthDays(year: number, month: number): (string | null)[] {
  const blanks = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length: count }, (_, index) => dayKey(new Date(year, month, index + 1))),
  ];
}

export function newEntry(date: string, fields: Partial<Note>): Note {
  const now = new Date();
  return {
    id: crypto.randomUUID(),
    content: '',
    timestamp: now.toLocaleString(),
    time: now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
    date,
    ...fields,
  };
}

/** Adds or changes the one check-in a day can have. */
export function withMood(data: VaultData, date: string, change: Partial<MoodEntry>): VaultData {
  const existing = data.moods.find((mood) => mood.date === date);
  const next: MoodEntry = { score: 3, feelings: [], ...existing, ...change, date };
  return { ...data, moods: [...data.moods.filter((mood) => mood.date !== date), next] };
}

export function diaryAsText(data: VaultData, moodName: (score: number) => string): string {
  const days = new Map<string, Note[]>();
  for (const note of data.notes) {
    const day = entryDay(note) ?? '';
    days.set(day, [...(days.get(day) ?? []), note]);
  }
  for (const mood of data.moods) if (!days.has(mood.date)) days.set(mood.date, []);
  return [...days.keys()]
    .sort()
    .map((day) => {
      const mood = data.moods.find((entry) => entry.date === day);
      const lines = [day ? longDate(day) : 'No date'];
      if (mood) lines.push(`Mood: ${[moodName(mood.score), ...mood.feelings].join(', ')}`);
      for (const note of [...days.get(day)!].reverse()) {
        lines.push('', ...(note.title ? [note.title] : []), note.content);
        if (note.tags?.length) lines.push(note.tags.map((tag) => `#${tag}`).join(' '));
      }
      return lines.join('\n');
    })
    .join('\n\n----------\n\n');
}
