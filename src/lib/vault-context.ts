import { createContext, useContext } from 'react';
import type { VaultData } from './vault';

export interface VaultApi {
  /** plain: no PIN set. locked: PIN needed. unlocked: PIN set and entered. */
  status: 'plain' | 'locked' | 'unlocked';
  data: VaultData;
  saveError: string | null;
  update: (change: (data: VaultData) => VaultData) => void;
  setPin: (pin: string) => Promise<void>;
  removePin: () => Promise<void>;
  unlock: (pin: string) => Promise<boolean>;
  lock: () => Promise<void>;
  erase: () => Promise<void>;
}

export const VaultContext = createContext<VaultApi | null>(null);

export function useVault(): VaultApi {
  const vault = useContext(VaultContext);
  if (!vault) throw new Error('useVault must be used inside VaultProvider');
  return vault;
}
