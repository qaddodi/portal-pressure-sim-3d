// Which build asked: a page or worker that reads a data file whose name carries no hash (baked/, patients/, lobule/) adds `?b=<its commit>` so the service worker (scripts/pwa.mjs) answers from the
// copy that build holds, never from the newest deploy's (20 Dec audit M4: a tab left open through a deploy decoded the new build's data with its old code). No commit (a local run): nothing is added.
import { buildLabel } from '../ui/shell/build-pill.ts';

/** The query key; the worker reads the same one. */
export const BUILD_KEY = 'b';

/** `url` asking as the build `build` (default: the one this code was built into). */
export function forBuild(url: string, build: string = buildLabel((import.meta as { env?: { VITE_BUILD?: string } }).env?.VITE_BUILD)): string {
  if (!build) return url;
  return `${url}${url.includes('?') ? '&' : '?'}${BUILD_KEY}=${encodeURIComponent(build)}`;
}
