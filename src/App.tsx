import { useCallback, useRef, useState } from 'react';
import Assistant from './components/Assistant';
import Community from './components/Community';
import CrisisSupport from './components/CrisisSupport';
import Diary from './components/Diary';
import Exercises from './components/Exercises';
import Help from './components/Help';
import Home from './components/Home';
import Moderate from './components/Moderate';
import Nav from './components/Nav';
import Read from './components/Read';
import Therapists from './components/Therapists';
import VaultProvider from './components/VaultProvider';
import { useRoute } from './lib/route';

function App() {
  const main = useRef<HTMLElement>(null);
  const { view, item } = useRoute(
    useCallback(() => {
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    }, [])
  );
  // Counts requests for help; 0 means the helpline panel is closed.
  const [crisis, setCrisis] = useState(0);
  const [talking, setTalking] = useState(false);
  const showCrisis = useCallback(() => setCrisis((count) => count + 1), []);

  return (
    <VaultProvider>
      <div className="flex min-h-screen flex-col">
        <Nav view={view} talking={talking} />
        <main ref={main} tabIndex={-1} className="flex-1 outline-none">
          {view === 'home' && <Home />}
          {view === 'diary' && <Diary onCrisis={showCrisis} />}
          {/* Stays mounted, so looking at another screen does not end a conversation. */}
          <div hidden={view !== 'talk'}>
            <Assistant onCrisis={showCrisis} onTalkingChange={setTalking} />
          </div>
          {view === 'exercises' && <Exercises key={item} item={item} />}
          {view === 'read' && <Read item={item} />}
          {view === 'therapists' && <Therapists />}
          {view === 'community' && <Community onCrisis={showCrisis} />}
          {view === 'moderate' && <Moderate />}
          {view === 'help' && <Help />}
        </main>
        <footer className="on-dark bg-ink text-white/80">
          <div className="page flex flex-wrap justify-between gap-x-10 gap-y-2 py-8 text-sm">
            <p>Reflectify is not medical care and does not replace a doctor or therapist.</p>
            <p>Made with love by Rihan Akhtar</p>
          </div>
        </footer>
      </div>
      {crisis > 0 && <CrisisSupport request={crisis} onClose={() => setCrisis(0)} />}
    </VaultProvider>
  );
}

export default App;
