export interface Note {
  id: string;
  content: string;
  timestamp: string;
  /** The diary day, YYYY-MM-DD. Missing on notes from older versions. */
  date?: string;
  time?: string;
  title?: string;
  tags?: string[];
  edited?: boolean;
}

export interface MoodEntry {
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  /** 1 (very low) to 5 (great). */
  score: number;
  feelings: string[];
}

export interface VaultData {
  notes: Note[];
  moods: MoodEntry[];
}

export interface EncryptedVault {
  version: 1;
  iterations: number;
  salt: string;
  iv: string;
  data: string;
}

export interface VaultKey {
  key: CryptoKey;
  salt: string;
  iterations: number;
}

const ITERATIONS = 600_000;

export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function deriveKey(
  pin: string,
  salt = toBase64(crypto.getRandomValues(new Uint8Array(16))),
  iterations = ITERATIONS
): Promise<VaultKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveKey',
  ]);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
  return { key, salt, iterations };
}

export async function encryptVault(data: VaultData, vaultKey: VaultKey): Promise<EncryptedVault> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    vaultKey.key,
    new TextEncoder().encode(JSON.stringify(data))
  );
  return {
    version: 1,
    iterations: vaultKey.iterations,
    salt: vaultKey.salt,
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(encrypted)),
  };
}

/** Throws if the key is wrong or the stored data was changed. */
export async function decryptVault(vault: EncryptedVault, vaultKey: VaultKey): Promise<VaultData> {
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(vault.iv) },
    vaultKey.key,
    fromBase64(vault.data)
  );
  return JSON.parse(new TextDecoder().decode(decrypted)) as VaultData;
}
