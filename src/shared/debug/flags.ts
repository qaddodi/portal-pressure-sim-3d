// The one table of what the page's address can say: each row is a name, where it works (`gate`: 'live' everywhere, 'local' the preview or a local run)
// and its old spellings. Ask with `flagOn('perf')` or `flagValue('debug')`; lint rule unknown-flag holds every name read in src/ to a row here.
// What each means is in flag-meanings.ts (the boot entry carries only this table: tests/boot-entry.test.ts). Pure: a Node test loads it.
import { isPreview } from './gate.ts';

export type Gate = 'live' | 'local';
export interface Flag { id: string; group: 'Measure' | 'Pages' | 'Open'; gate: Gate; alias?: string }

const rows = (group: Flag['group'], gate: Gate, ids: string): Flag[] => ids.split(' ').map((id) => ({ id, group, gate }));

export const FLAGS: readonly Flag[] = Object.freeze([
  ...rows('Measure', 'live', 'perf'), ...rows('Measure', 'local', 'joins inspect'), ...rows('Measure', 'live', 'gl'), ...rows('Measure', 'local', 'watch'),
  ...rows('Pages', 'local', 'debug'), { id: 'gallery', group: 'Pages', gate: 'local', alias: 'debug' }, { id: 'check', group: 'Pages', gate: 'local', alias: 'debug=check' },
  ...rows('Pages', 'local', 'sweep audit layout promotion stress req go layouts safe promo extras sizes parallel depth speed sequence cases slides looks fast finish method apply'),
  ...rows('Pages', 'local', 'panels quiet bank seed noglass'), ...rows('Measure', 'local', 'lod'), ...rows('Pages', 'local', 'zoomflat laidzoom look'),
  ...rows('Open', 'local', 'capture snapshot'), ...rows('Pages', 'local', 'only steps fresh decks mode notespages pick rest talks'), ...rows('Open', 'local', 'view orbit chevrons paced'),
  // (the names below are read straight off the address, so they work on the released app too)
  ...rows('Open', 'live', 'script slide at slideId preset home presenter-view remote take notes tab nofig r'),
  ...rows('Measure', 'live', 'aa key capwhy split'), ...rows('Pages', 'live', 'trials embed'),
]);
/** A name the app reads from its address. Any other (a tracking tag a messaging app adds) means nothing to it. */
export const knownName = (name: string): boolean => FLAGS.some((f) => f.id === name);

/** `?debug` is the one name for the debug page; its value says which form. `?gallery` and `?check` are the old spellings and hear the new one. */
const DEBUG_FORMS: Record<string, Record<string, string>> = { gallery: { '': '', gallery: '' }, check: { check: '', full: 'full' } };

type Loc = { search: string; pathname: string; hostname: string };
type At = string | Loc | undefined;
const gateOpen = (id: string, loc: Loc): boolean => (FLAGS.find((f) => f.id === id)?.gate ?? 'local') === 'live' || isPreview(loc);
const here = (): Loc => (typeof location !== 'undefined' ? location : { search: '', pathname: '', hostname: '' });
const parts = (at: At): { search: string; loc: Loc | null } => (typeof at === 'string' ? { search: at, loc: null } : { search: (at ?? here()).search || '', loc: at ?? here() });

export const searchNow = (): string => here().search || '';

function item(id: string, search: string): string | null {
  const v = new URLSearchParams(search).get(id);
  return v === null ? null : v;
}

/** The text after "=" (decoded; '' for a bare flag), or null when the flag is absent or its gate is shut here. `at`: a Location-like or a plain search string (no gate then). */
export function flagValue(id: string, at?: At): string | null {
  const p = parts(at);
  if (p.loc && !gateOpen(id, p.loc)) return null;
  const own = item(id, p.search);
  if (own !== null) return own;
  const forms = DEBUG_FORMS[id];
  if (!forms) return null;
  const d = item('debug', p.search);
  if (d === null) return null;
  const v = forms[d];
  return v === undefined ? null : v;
}
/** True when the flag is in the address (and its gate is open here). */
export const flagOn = (id: string, at?: At): boolean => flagValue(id, at) !== null;
export const flagNumber = (id: string, at?: At): number | null => { const v = flagValue(id, at); const n = v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? n : null; };
/** Whether the address asks for the inspector panel: `?inspect`, or `?joins=debug` (the diagnostics it replaced). */
export const inspectRequested = (at?: At): boolean => flagOn('inspect', at) || flagValue('joins', at) === 'debug';

/** Which debug page the address asks for: 'gallery' (?debug, ?gallery), 'check' (?debug=check, ?check), 'full' (?debug=full, ?check=full), or null. */
export function debugPage(at?: At): 'gallery' | 'check' | 'full' | null {
  const p = parts(at);
  if (p.loc && !isPreview(p.loc)) return null;
  const d = item('debug', p.search), g = item('gallery', p.search), c = item('check', p.search);
  if (d === 'check' || (d === null && c === '')) return 'check';
  if (d === 'full' || c === 'full') return 'full';
  if (d !== null || g !== null) return 'gallery';
  return null;
}

/** Which self-test the address asks for: 'frames' (the outer page that holds the app in sized frames, one after the other), 'here' (this screen only), 'run' (the app inside a frame, which starts at once and reports to its parent), or null.
 *  A bare ?audit is the frames page where a mouse is the pointer (a Mac) and 'here' on a touch screen (an iPhone or iPad runs its own size, never a frame of another). */
export function auditPage(at?: At, fine = false): 'frames' | 'here' | 'run' | 'capture' | null {
  const v = flagValue('audit', at);
  if (v === null) return null;
  if (v === 'run' || v === 'here' || v === 'frames' || v === 'capture') return v;
  return fine ? 'frames' : 'here';
}

/** The rest of an address's query once these flags are taken out, in its order (the device frame keeps everything but `debug`, `gallery` and `device`, so the page inside it opens as the address asked). */
export function queryWithout(search: string, drop: readonly string[]): string {
  const q = new URLSearchParams(search || '');
  for (const k of drop) q.delete(k);
  return q.toString();
}
