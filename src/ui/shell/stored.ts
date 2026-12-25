// Privacy's last line reads the storage itself (Pages.tsx StoredLine).
import { STORAGE_PREFIX } from '../../state/settings.ts';

/** Whether this simulator has stored anything on this device (Privacy's last line; audit 10 Dec: it always said nothing was, even with settings, a talk's place or a patient saved). */
export function storedAnything(stores: readonly (Pick<Storage, 'length' | 'key'> | null)[], names: readonly string[] = []): boolean {
  for (const st of stores) {
    if (!st) continue;
    try {
      for (let i = 0; i < st.length; i++) { const k = st.key(i); if (k && (k.startsWith(STORAGE_PREFIX) || names.includes(k))) return true; }
    } catch { /* storage unavailable: nothing readable is stored */ }
  }
  return false;
}
