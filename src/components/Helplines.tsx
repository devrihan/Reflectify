import { HELPLINES } from '../lib/crisis';

export default function Helplines() {
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {HELPLINES.map((line) => (
        <li key={line.place} className="rounded-3xl bg-surface p-6">
          <p className="text-sm text-soft">{line.place}</p>
          <p className="text-2xl font-semibold leading-tight tracking-tight">{line.name}</p>
          <p className="text-sm text-soft">{line.detail}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {line.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="btn btn-help px-4 py-1.5"
              >
                {link.label}
              </a>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
