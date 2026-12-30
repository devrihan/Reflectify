import type { ReactNode } from 'react';
import type { DoodleName } from '../lib/exercises';

const spokes = (count: number, inner: number, outer: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    return <line key={i} x1={100 + x * inner} y1={100 + y * inner} x2={100 + x * outer} y2={100 + y * outer} />;
  });

const SHAPES: Record<DoodleName, ReactNode> = {
  sun: (
    <>
      {[30, 48, 66, 84].map((r) => (
        <path key={r} d={`M${100 - r} 130a${r} ${r} 0 0 1 ${r * 2} 0`} />
      ))}
      <path d="M8 130h184M24 146h152M44 162h112" />
    </>
  ),
  moon: (
    <>
      <path d="M130 30a75 75 0 1 0 38 108A62 62 0 0 1 130 30z" />
      <path d="M160 52v18M151 61h18M178 88v10M173 93h10" />
    </>
  ),
  burst: <>{spokes(24, 14, 88)}</>,
  pebble: (
    <>
      {[1, 0.78, 0.56, 0.34].map((scale) => (
        <path
          key={scale}
          d="M20 110C20 60 70 34 112 40s74 36 68 78-52 58-94 52-66-24-66-60z"
          transform={`translate(${100 - 100 * scale} ${105 - 105 * scale}) scale(${scale})`}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </>
  ),
  star: (
    <>
      {[1, 0.7, 0.4].map((scale) => (
        <path
          key={scale}
          d="M100 12l24 58 62 6-47 41 14 61-53-32-53 32 14-61-47-41 62-6z"
          transform={`translate(${100 - 100 * scale} ${100 - 100 * scale}) scale(${scale})`}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </>
  ),
  link: (
    <>
      <circle cx="72" cy="86" r="54" />
      <circle cx="128" cy="86" r="54" />
      <circle cx="100" cy="126" r="54" />
    </>
  ),
};

/** Line drawings that take the colour of the text around them. */
export default function Doodle({ name, className = '' }: { name: DoodleName; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className={`pointer-events-none ${className}`}>
      {SHAPES[name]}
    </svg>
  );
}
