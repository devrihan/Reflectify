import { COLLECTIONS } from '../lib/exercises';
import Doodle from './Doodle';

export default function ExerciseTiles() {
  return (
    <ul className="grid grid-cols-2 overflow-hidden rounded-3xl lg:grid-cols-3">
      {COLLECTIONS.map((collection) => (
        <li key={collection.id}>
          <a
            href={`#exercises/${collection.id}`}
            className="group relative flex h-56 flex-col justify-end overflow-hidden p-5 -outline-offset-4 sm:h-72 sm:p-7"
            style={{ background: collection.background, color: collection.ink }}
          >
            <Doodle
              name={collection.doodle}
              className="absolute -right-6 -top-6 h-44 w-44 opacity-45 transition-transform duration-500 group-hover:rotate-12 motion-reduce:transition-none sm:h-60 sm:w-60"
            />
            <h3 className="relative max-w-[9ch] text-3xl leading-[0.95] sm:text-5xl">{collection.title}</h3>
            <p className="relative mt-2 text-sm sm:text-base">{collection.exercises.length} exercises</p>
          </a>
        </li>
      ))}
    </ul>
  );
}
