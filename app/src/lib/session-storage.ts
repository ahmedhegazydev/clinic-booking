import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import type { Session } from '../types';

// The login token is kept in the iOS Keychain / Android Keystore, not in plain app storage.
const KEY = 'clinic.session';

// The plugin's web fallback stores values with btoa(), which only accepts Latin-1 text,
// so Arabic names would throw. Percent-encoding keeps the stored value ASCII on every platform.
export const encodeSession = (session: Session) => encodeURIComponent(JSON.stringify(session));
export const decodeSession = (value: string) => JSON.parse(decodeURIComponent(value)) as Session;

export async function loadSession(): Promise<Session | null> {
  try {
    const { value } = await SecureStoragePlugin.get({ key: KEY });
    return decodeSession(value);
  } catch {
    return null; // nothing saved yet
  }
}

export async function saveSession(session: Session | null) {
  if (session) await SecureStoragePlugin.set({ key: KEY, value: encodeSession(session) });
  else await SecureStoragePlugin.remove({ key: KEY }).catch(() => undefined);
}
