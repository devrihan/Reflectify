import { MOODS } from '../lib/mood';

function Face({ score }: { score: number }) {
  // The mouth goes from a frown to a smile.
  const bend = 15.5 + (score - 3) * 2.6;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="h-full w-full">
      <circle cx="12" cy="12" r="10" />
      <path d={`M8 ${16.5 - (score - 3) * 0.7}Q12 ${bend + (score === 3 ? 1 : 0)} 16 ${16.5 - (score - 3) * 0.7}`} />
      <path d="M8.7 9.3v.8M15.3 9.3v.8" />
    </svg>
  );
}

interface Props {
  value?: number;
  onChange: (score: number) => void;
  compact?: boolean;
}

export default function MoodPicker({ value, onChange, compact }: Props) {
  return (
    <div className={compact ? 'flex gap-1' : 'grid grid-cols-5 gap-1 sm:gap-2'}>
      {MOODS.map(({ score, name }) => (
        <button
          key={score}
          onClick={() => onChange(score)}
          aria-pressed={value === score}
          aria-label={name}
          title={name}
          className={`transition-colors aria-pressed:bg-accent aria-pressed:text-white ${
            compact ? 'rounded-full p-1.5 hover:bg-ground' : 'rounded-xl px-1 py-3 text-center hover:bg-white/40'
          }`}
        >
          <span className={`mx-auto block ${compact ? 'h-6 w-6' : 'h-9 w-9 sm:h-11 sm:w-11'}`}>
            <Face score={score} />
          </span>
          {!compact && <span className="mt-2 block text-sm font-medium leading-tight">{name}</span>}
        </button>
      ))}
    </div>
  );
}
