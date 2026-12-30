import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { View } from '../lib/route';

const ITEMS: { view: View; label: string }[] = [
  { view: 'home', label: 'Home' },
  { view: 'talk', label: 'Talk' },
  { view: 'diary', label: 'Diary' },
  { view: 'exercises', label: 'Exercises' },
  { view: 'read', label: 'Read' },
  { view: 'therapists', label: 'Therapists' },
  { view: 'community', label: 'Community' },
];

export default function Nav({ view, talking }: { view: View; talking: boolean }) {
  const [open, setOpen] = useState(false);
  const current = view === 'moderate' ? 'community' : view;
  const label = ITEMS.find((item) => item.view === current)?.label ?? 'Get help';
  const running = (
    <span className="ml-2 inline-block h-2 w-2 rounded-full bg-[#ff7d9c]">
      <span className="sr-only">(session running)</span>
    </span>
  );

  return (
    <header className="on-dark sticky top-0 z-50 bg-accent text-white">
      <div className="page flex h-16 items-center justify-between gap-6">
        <a href="#home" className="text-2xl font-bold tracking-tight">
          Reflectify
        </a>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex gap-7">
            {ITEMS.map((item) => (
              <li key={item.view}>
                <a
                  href={`#${item.view}`}
                  aria-current={current === item.view ? 'page' : undefined}
                  className="border-b-2 border-transparent py-1 text-white/80 hover:text-white aria-[current]:border-violet aria-[current]:text-white"
                >
                  {item.label}
                  {item.view === 'talk' && talking && running}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-4">
          <a href="#help" className="rounded-full bg-white px-4 py-1.5 font-medium text-help hover:bg-ground">
            Get help
          </a>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : `Open menu. Current page: ${label}`}
            className="flex items-center gap-2 lg:hidden"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            {!open && talking && running}
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="Main" className="absolute inset-x-0 top-16 h-[calc(100dvh-4rem)] overflow-y-auto bg-accent lg:hidden">
          <ul className="page py-4">
            {ITEMS.map((item) => (
              <li key={item.view} className="border-b border-white/20">
                <a
                  href={`#${item.view}`}
                  onClick={() => setOpen(false)}
                  aria-current={current === item.view ? 'page' : undefined}
                  className="block py-3 text-3xl font-semibold tracking-tight aria-[current]:text-violet"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
