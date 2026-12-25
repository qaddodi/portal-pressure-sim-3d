// One way to read a baked data file (25 Dec review, F7): a file that is not there or cannot be read is counted as a fault, never passed over in silence.
// Every caller has a live fallback, so null only means "work it out"; the count reaches the screen report's health part, the Sweep and the Full check.
import { caught } from '../../../shared/caught.ts';
import { forBuild } from '../../../pwa/for-build.ts';

/** The file's parsed JSON, or null. `file` is the path under the site's base; `what` names it in the fault count. */
export async function fetchBaked<T>(file: string, what: string): Promise<T | null> {
  try {
    const env = (import.meta as { env?: { BASE_URL?: string } }).env;
    const r = await fetch(forBuild(`${env?.BASE_URL ?? '/'}${file}`));
    if (!r.ok) throw new Error(`${r.status} for ${file}`);
    return (await r.json()) as T;
  } catch (e) {
    caught(`baked:${what}`, e);
    console.warn(`[baked] ${what} unavailable, working it out live:`, e instanceof Error ? e.message : e);
    return null;
  }
}
