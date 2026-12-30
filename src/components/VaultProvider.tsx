import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  decryptVault,
  deriveKey,
  encryptVault,
  type EncryptedVault,
  type VaultData,
  type VaultKey,
} from '../lib/vault';
import { VaultContext, type VaultApi } from '../lib/vault-context';

const NOTES_KEY = 'notes';
const MOODS_KEY = 'moods';
const VAULT_KEY = 'reflectify-vault';
const EMPTY: VaultData = { notes: [], moods: [] };

function readList<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? (value as T[]) : [];
  } catch {
    return [];
  }
}

const readPlain = (): VaultData => ({ notes: readList(NOTES_KEY), moods: readList(MOODS_KEY) });

function writePlain(data: VaultData) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(data.notes));
  localStorage.setItem(MOODS_KEY, JSON.stringify(data.moods));
}

function removePlain() {
  localStorage.removeItem(NOTES_KEY);
  localStorage.removeItem(MOODS_KEY);
}

const readEncrypted = () => JSON.parse(localStorage.getItem(VAULT_KEY)!) as EncryptedVault;
const hasEncrypted = () => localStorage.getItem(VAULT_KEY) !== null;

export default function VaultProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<VaultApi['status']>(() => (hasEncrypted() ? 'locked' : 'plain'));
  const [data, setData] = useState<VaultData>(() => (hasEncrypted() ? EMPTY : readPlain()));
  const [saveError, setSaveError] = useState<string | null>(null);
  const latest = useRef(data);
  const vaultKey = useRef<VaultKey | null>(null);
  // Encrypting is async, so writes go through a queue to land in order.
  const queue = useRef<Promise<void>>(Promise.resolve());

  const show = useCallback((next: VaultData) => {
    latest.current = next;
    setData(next);
  }, []);

  const enqueue = useCallback((job: () => Promise<void>) => {
    const run = queue.current.then(job);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  const forget = useCallback(() => {
    vaultKey.current = null;
    show(EMPTY);
    setStatus('locked');
  }, [show]);

  const update = useCallback<VaultApi['update']>(
    (change) => {
      // While locked there is no key, and saving would write readable text.
      if (hasEncrypted() && !vaultKey.current) return;
      const next = change(latest.current);
      show(next);
      enqueue(async () => {
        // The diary saves on every keystroke; only the newest version matters.
        if (next !== latest.current) return;
        const key = vaultKey.current;
        if (key) localStorage.setItem(VAULT_KEY, JSON.stringify(await encryptVault(next, key)));
        else writePlain(next);
      }).then(
        () => setSaveError(null),
        () => setSaveError('Could not save. Your browser storage may be full or blocked.')
      );
    },
    [enqueue, show]
  );

  const setPin = useCallback(
    (pin: string) =>
      enqueue(async () => {
        const key = await deriveKey(pin);
        // Repeat if something was written while encrypting, so nothing is lost.
        let snapshot: VaultData;
        let encrypted: EncryptedVault;
        do {
          snapshot = latest.current;
          encrypted = await encryptVault(snapshot, key);
          await decryptVault(encrypted, key);
        } while (snapshot !== latest.current);
        localStorage.setItem(VAULT_KEY, JSON.stringify(encrypted));
        // Only drop the readable copy once the encrypted one is stored and verified.
        removePlain();
        vaultKey.current = key;
        setStatus('unlocked');
      }),
    [enqueue]
  );

  const removePin = useCallback(
    () =>
      enqueue(async () => {
        writePlain(latest.current);
        localStorage.removeItem(VAULT_KEY);
        vaultKey.current = null;
        setStatus('plain');
      }),
    [enqueue]
  );

  const unlock = useCallback(
    async (pin: string) => {
      const encrypted = readEncrypted();
      const key = await deriveKey(pin, encrypted.salt, encrypted.iterations);
      try {
        const decrypted = await decryptVault(encrypted, key);
        vaultKey.current = key;
        show(decrypted);
        setStatus('unlocked');
        return true;
      } catch {
        return false;
      }
    },
    [show]
  );

  const lock = useCallback(() => enqueue(async () => forget()), [enqueue, forget]);

  const erase = useCallback(
    () =>
      enqueue(async () => {
        localStorage.removeItem(VAULT_KEY);
        removePlain();
        vaultKey.current = null;
        show(EMPTY);
        setStatus('plain');
      }),
    [enqueue, show]
  );

  // Pick up changes made in another tab, so an older tab does not overwrite them.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && ![NOTES_KEY, MOODS_KEY, VAULT_KEY].includes(event.key)) return;
      void enqueue(async () => {
        if (!hasEncrypted()) {
          vaultKey.current = null;
          show(readPlain());
          setStatus('plain');
          return;
        }
        if (!vaultKey.current) return forget();
        try {
          show(await decryptVault(readEncrypted(), vaultKey.current));
        } catch {
          forget();
        }
      });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [enqueue, forget, show]);

  const api = useMemo(
    () => ({ status, data, saveError, update, setPin, removePin, unlock, lock, erase }),
    [status, data, saveError, update, setPin, removePin, unlock, lock, erase]
  );
  return <VaultContext.Provider value={api}>{children}</VaultContext.Provider>;
}
