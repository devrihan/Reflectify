import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import Helplines from './Helplines';

interface Props {
  /** Changes each time support is needed, so the panel takes focus again. */
  request: number;
  onClose: () => void;
}

export default function CrisisSupport({ request, onClose }: Props) {
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    // Leave the cursor where it is if the person is in the middle of writing.
    if (!document.activeElement?.matches('input, textarea')) panel.current?.focus({ preventScroll: true });
  }, [request]);

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      role="alert"
      aria-labelledby="crisis-title"
      className="fixed inset-x-2 bottom-2 z-[60] mx-auto max-h-[70vh] max-w-4xl overflow-y-auto rounded-3xl border-2 border-help bg-ground p-5 shadow-2xl outline-none md:bottom-4"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 id="crisis-title" className="text-2xl">
            You don't have to face this alone
          </h2>
          <p className="mt-1">
            If you might hurt yourself or are in danger, please talk to a person now. In an emergency call 112 in India,
            911 in the US, or your local number.
          </p>
        </div>
        <button onClick={onClose} aria-label="Close helplines" className="p-1 text-soft hover:text-ink">
          <X className="h-6 w-6" />
        </button>
      </div>
      <Helplines />
    </aside>
  );
}
