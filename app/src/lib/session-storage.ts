import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import type { Session } from '../types';

// The login token is kept in the iOS Keychain / Android Keystore, not in plain app storage.
const KEY = 'clinic.session';

export async function loadSession(): Promise<Session | null> {
  try {
    const { value } = await SecureStoragePlugin.get({ key: KEY });
    return JSON.parse(value) as Session;
  } catch {
    return null; // nothing saved yet
  }
}

export async function saveSession(session: Session | null) {
  if (session) await SecureStoragePlugin.set({ key: KEY, value: JSON.stringify(session) });
  else await SecureStoragePlugin.remove({ key: KEY }).catch(() => undefined);
}
