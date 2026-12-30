import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { useVault } from '../lib/vault-context';

const MIN_LENGTH = 6;

/** Shown in place of private content while it is locked. */
export function UnlockCard() {
  const { unlock, erase } = useVault();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!(await unlock(pin))) setError('That PIN did not work.');
    } catch {
      setError('The saved data could not be read.');
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-sm space-y-4 py-6 text-center">
      <Lock className="mx-auto h-8 w-8 text-accent" />
      <p>Your diary and check-ins are locked.</p>
      <form onSubmit={submit} className="flex gap-2">
        <input
          type="password"
          autoComplete="current-password"
          value={pin}
          onChange={(event) => setPin(event.target.value)}
          aria-label="PIN or passphrase"
          placeholder="PIN or passphrase"
          className="field min-w-0 flex-1"
        />
        <button type="submit" disabled={busy || !pin} className="btn btn-primary">
          {busy ? 'Checking…' : 'Unlock'}
        </button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-help">
          {error}
        </p>
      )}
      {confirmErase ? (
        <div className="space-y-2 text-sm">
          <p>A forgotten PIN can't be recovered. Erasing deletes your whole diary and all check-ins for good.</p>
          <div className="flex justify-center gap-2">
            <button onClick={() => void erase()} className="btn btn-help">
              Erase everything
            </button>
            <button onClick={() => setConfirmErase(false)} className="btn btn-quiet">
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setConfirmErase(true)} className="link text-sm">
          Forgot your PIN?
        </button>
      )}
    </div>
  );
}

/** Add, remove or use the PIN. Shown while content is readable. */
export function VaultControls() {
  const { status, setPin, removePin, lock } = useVault();
  const [open, setOpen] = useState(false);
  const [pin, setPinText] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === 'unlocked') {
    return (
      <div className="flex flex-wrap gap-2">
        <button onClick={() => void lock()} className="btn btn-quiet text-sm">
          <Lock className="h-4 w-4" /> Lock now
        </button>
        <button
          onClick={() => removePin().catch(() => setError('Could not remove the PIN.'))}
          className="btn btn-quiet text-sm"
        >
          Remove PIN
        </button>
        {error && <p role="alert" className="text-sm text-help">{error}</p>}
      </div>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pin.length < MIN_LENGTH) return setError(`Use at least ${MIN_LENGTH} characters.`);
    if (pin !== repeat) return setError('The two entries do not match.');
    setBusy(true);
    setError(null);
    try {
      await setPin(pin);
      setOpen(false);
      setPinText('');
      setRepeat('');
    } catch {
      setError('Could not turn on the PIN. Nothing was changed.');
    }
    setBusy(false);
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn btn-quiet text-sm">
        <Lock className="h-4 w-4" /> Protect with a PIN
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="w-full space-y-3 rounded-2xl bg-surface p-5">
      <p className="text-sm">
        This encrypts your diary and check-ins on this device. A longer passphrase is much harder to guess than
        digits. If you forget it, nothing can be recovered.
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          type="password"
          autoComplete="new-password"
          value={pin}
          onChange={(event) => setPinText(event.target.value)}
          aria-label="New PIN or passphrase"
          placeholder="PIN or passphrase"
          className="field min-w-0 flex-1"
        />
        <input
          type="password"
          autoComplete="new-password"
          value={repeat}
          onChange={(event) => setRepeat(event.target.value)}
          aria-label="Repeat it"
          placeholder="Repeat it"
          className="field min-w-0 flex-1"
        />
      </div>
      {error && <p role="alert" className="text-sm text-help">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="btn btn-primary">
          {busy ? 'Encrypting…' : 'Turn on'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-quiet">
          Cancel
        </button>
      </div>
    </form>
  );
}
