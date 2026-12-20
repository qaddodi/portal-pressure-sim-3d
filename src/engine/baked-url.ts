// Where the build's baked patients file is, as the simulation worker asks for it. The build's base is relative (`./`, vite.config.ts), which a page resolves against its own address but
// a WORKER resolves against the worker script's: `./patients/baked.json` from `<site>/assets/worker-xxx.js` is `<site>/assets/patients/baked.json`, which is not there (7 Dec 2026: the
// bake was made and shipped and never read, every Decompensated pick still took 8 to 10 s). The worker lives in `assets/` in every build, so the file is one folder up from it.
import { forBuild } from '../pwa/for-build.ts';

/** The address of `patients/baked.json` for a worker started at `workerUrl`, carrying the bake's signature `sig` and the build that asks (pwa/for-build.ts); '' when there is nothing to ask for (no signature, or a worker not in `assets/`: the dev server). */
export function bakedPatientsUrl(workerUrl: string, sig: string | undefined, build?: string): string {
  if (!sig) return '';
  const here = new URL(workerUrl);
  if (!/\/assets\/[^/]*$/.test(here.pathname)) return '';
  return forBuild(new URL(`../patients/baked.json?v=${sig.slice(0, 16)}`, here).href, build);
}
