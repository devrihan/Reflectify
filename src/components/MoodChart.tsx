import { useState } from 'react';
import { recentDays } from '../lib/diary';
import { moodFor } from '../lib/mood';
import type { MoodEntry } from '../lib/vault';

const WIDTH = 560;
const HEIGHT = 190;
const LEFT = 62;
const RIGHT = 14;
const TOP = 14;
const BOTTOM = 28;

const shortDate = (date: Date) => date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const moodLabel = (score: number) => moodFor(score)?.name ?? '';

export default function MoodChart({ entries, days }: { entries: MoodEntry[]; days: number }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const slots = recentDays(entries, days);
  const step = (WIDTH - LEFT - RIGHT) / (days - 1);
  const x = (index: number) => LEFT + index * step;
  const y = (score: number) => TOP + ((5 - score) / 4) * (HEIGHT - TOP - BOTTOM);
  const logged = slots.flatMap((slot, index) => (slot.entry ? [{ ...slot, index, entry: slot.entry }] : []));
  // Days without a check-in break the line instead of being drawn as if known.
  const path = logged
    .map(({ index, entry }, i) => `${i && logged[i - 1].index === index - 1 ? 'L' : 'M'}${x(index)},${y(entry.score)}`)
    .join(' ');
  const active = logged.find(({ index }) => index === hovered);
  const ticks = [0, Math.round((days - 1) / 2), days - 1];

  if (!logged.length) return <p className="py-6 text-soft">Check in above and this will start to fill in.</p>;

  return (
    <div>
      <div className="relative" onMouseLeave={() => setHovered(null)}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label={`Your mood over the last ${days} days. The table below has every value.`}>
          {[1, 3, 5].map((score) => (
            <g key={score}>
              <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(score)} y2={y(score)} stroke="#d0caf2" />
              <text x={LEFT - 10} y={y(score) + 4} textAnchor="end" fontSize="12" fill="#575089">
                {moodLabel(score)}
              </text>
            </g>
          ))}
          {ticks.map((index) => (
            <text
              key={index}
              x={x(index)}
              y={HEIGHT - 6}
              textAnchor={index === 0 ? 'start' : index === days - 1 ? 'end' : 'middle'}
              fontSize="12"
              fill="#575089"
            >
              {index === days - 1 ? 'Today' : shortDate(slots[index].date)}
            </text>
          ))}
          {active && <line x1={x(active.index)} x2={x(active.index)} y1={TOP} y2={HEIGHT - BOTTOM} stroke="#575089" />}
          <path d={path} fill="none" stroke="#1b0c8f" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {logged.map(({ index, entry }) => (
            <circle key={index} cx={x(index)} cy={y(entry.score)} r={hovered === index ? 6 : 4} fill="#1b0c8f" stroke="#ffffff" strokeWidth="2" />
          ))}
          {slots.map((_, index) => (
            <rect
              key={index}
              x={x(index) - step / 2}
              y={0}
              width={step}
              height={HEIGHT}
              fill="transparent"
              onMouseEnter={() => setHovered(index)}
              onClick={() => setHovered(index)}
            />
          ))}
        </svg>
        {active && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-36 rounded-lg border border-line bg-surface p-2 text-sm leading-snug shadow-lg"
            style={active.index > days / 2 ? { right: `${100 - (x(active.index) / WIDTH) * 100 + 2}%` } : { left: `${(x(active.index) / WIDTH) * 100 + 2}%` }}
          >
            <p className="font-medium">{moodLabel(active.entry.score)}</p>
            <p className="text-soft">{shortDate(active.date)}</p>
            {active.entry.feelings.length > 0 && <p className="mt-1">{active.entry.feelings.join(', ')}</p>}
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-soft hover:text-ink">Show as a table</summary>
        <div className="mt-2 max-h-48 overflow-y-auto">
          <table className="w-full text-left">
            <thead className="text-soft">
              <tr>
                <th className="py-1 font-medium">Day</th>
                <th className="font-medium">Mood</th>
                <th className="font-medium">Feelings</th>
              </tr>
            </thead>
            <tbody>
              {[...logged].reverse().map(({ date, entry }) => (
                <tr key={entry.date} className="border-t border-line">
                  <td className="py-1">{shortDate(date)}</td>
                  <td>{moodLabel(entry.score)}</td>
                  <td>{entry.feelings.join(', ') || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
