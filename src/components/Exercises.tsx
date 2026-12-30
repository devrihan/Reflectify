import { useEffect, useState } from 'react';
import { useSleepSound } from '../hooks/useSleepSound';
import { findCollection, type BreathStep, type Exercise } from '../lib/exercises';
import Doodle from './Doodle';
import ExerciseTiles from './ExerciseTiles';

function Breath({ steps }: { steps: BreathStep[] }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (startedAt === null) return;
    // Measured from the clock, so it stays right if the tab is slowed down.
    const timer = setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 100);
    return () => clearInterval(timer);
  }, [startedAt]);

  const running = startedAt !== null;
  const cycle = steps.reduce((total, step) => total + step.seconds, 0);
  let position = elapsed % cycle;
  let index = 0;
  while (position >= steps[index].seconds) position -= steps[index++].seconds;
  const step = steps[index];

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8">
      <div className="relative flex h-72 w-72 items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-violet motion-reduce:!transform-none"
          style={{
            transform: `scale(${running ? step.scale : 0.55})`,
            transition: `transform ${running ? step.seconds : 0.5}s ease-in-out`,
          }}
        />
        <div className="relative text-center text-ink">
          <p aria-live="polite" className="text-xl font-semibold">
            {running ? step.label : 'Ready'}
          </p>
          {running && (
            <p aria-hidden="true" className="text-4xl font-semibold">
              {Math.ceil(step.seconds - position)}
            </p>
          )}
        </div>
      </div>
      <button
        onClick={() => {
          setElapsed(0);
          setStartedAt(running ? null : Date.now());
        }}
        className="btn btn-primary"
      >
        {running ? 'Stop' : 'Start'}
      </button>
      <p className="text-sm text-white/80">If you feel dizzy, stop and breathe normally.</p>
    </div>
  );
}

function Steps({ steps }: { steps: string[] }) {
  const [step, setStep] = useState(0);
  const last = step === steps.length - 1;
  return (
    <div className="flex flex-1 flex-col">
      <p aria-live="polite" className="flex flex-1 items-center py-10 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
        {steps[step]}
      </p>
      <div className="flex items-center justify-between gap-4">
        <p className="text-violet">
          Step {step + 1} of {steps.length}
        </p>
        <div className="flex gap-2">
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="btn btn-quiet">
              Back
            </button>
          )}
          <button onClick={() => setStep(last ? 0 : step + 1)} className="btn btn-primary">
            {last ? 'Start again' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Sound({ sound }: { sound: 'brown' | 'rain' | 'waves' }) {
  const { playing, play, stop } = useSleepSound(sound);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <div aria-hidden="true" className="flex h-32 items-center gap-2">
        {[40, 75, 100, 60, 90, 50, 80, 45].map((height, index) => (
          <span key={index} className="w-3 rounded-full bg-violet transition-all duration-1000" style={{ height: playing ? `${height}%` : '12%' }} />
        ))}
      </div>
      <button onClick={playing ? stop : play} className="btn btn-primary">
        {playing ? 'Stop' : 'Play'}
      </button>
      <p className="text-sm text-white/80">Keep the volume low. It plays until you stop it or leave this page.</p>
    </div>
  );
}

function Player({ exercise }: { exercise: Exercise }) {
  return (
    <section aria-label={exercise.title} className="on-dark flex min-h-[32rem] flex-col rounded-3xl bg-accent p-6 text-white sm:p-10">
      <h2 className="text-2xl">{exercise.title}</h2>
      <p className="mt-1 text-white/85">{exercise.about}</p>
      {exercise.kind === 'breath' && <Breath steps={exercise.steps} />}
      {exercise.kind === 'steps' && <Steps steps={exercise.steps} />}
      {exercise.kind === 'sound' && <Sound sound={exercise.sound} />}
    </section>
  );
}

export default function Exercises({ item }: { item: string }) {
  const collection = findCollection(item);
  const [chosen, setChosen] = useState('');

  if (!collection) {
    return (
      <div className="page py-14">
        <h1 className="title mb-10">What would help right now?</h1>
        <ExerciseTiles />
      </div>
    );
  }

  const exercise = collection.exercises.find((candidate) => candidate.id === chosen) ?? collection.exercises[0];
  return (
    <>
      <div className="relative overflow-hidden" style={{ background: collection.background, color: collection.ink }}>
        <Doodle name={collection.doodle} className="absolute -top-10 right-0 h-80 w-80 opacity-45" />
        <div className="page relative py-12">
          <a href="#exercises" className="link">
            All exercises
          </a>
          <h1 className="title mt-6">{collection.title}</h1>
        </div>
      </div>
      <div className="page grid gap-6 py-10 lg:grid-cols-[1fr_2fr]">
        <ul className="space-y-2">
          {collection.exercises.map((candidate) => (
            <li key={candidate.id}>
              <button
                onClick={() => setChosen(candidate.id)}
                aria-pressed={candidate === exercise}
                className="w-full rounded-2xl p-4 text-left transition-colors hover:bg-surface aria-pressed:bg-violet"
              >
                <span className="block text-xl font-semibold">{candidate.title}</span>
                <span className="block">{candidate.about}</span>
              </button>
            </li>
          ))}
        </ul>
        <Player key={exercise.id} exercise={exercise} />
      </div>
    </>
  );
}
