// Where each presentation was left, so the Present menu can offer "Resume 7 / 12" (2D resume.js). One small record per deck on this device: { at, n, s } (the stop, outline included, the deck's
// stop count then, and the id of the slide standing there). The slide id is what a resume opens (review 16 Dec TALK-01): slides are split per screen (decks/overlay.ts), so the same talk has
// another count on an iPhone than on a Mac, and a talk left on one opens on the same slide on the other (a part that screen does not cut opens its slide, deck/slide-at.ts stopOfSlide).
// A record with no slide id (made before 16 Dec) keeps the old rule: a count that has changed starts from the beginning. The first stop or the last (the talk is over) forgets it.
import { STORAGE_PREFIX } from '../../state/settings.ts';

const KEY = `${STORAGE_PREFIX}resume`;
const MAX = 40;
type All = Record<string, { at: number; n: number; w: number; s?: string }>;

function readAll(): All {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
function writeAll(all: All): void {
  const ids = Object.keys(all).sort((a, b) => (all[a]?.w || 0) - (all[b]?.w || 0));
  for (const id of ids.slice(0, Math.max(0, ids.length - MAX))) delete all[id];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage unavailable */ }
}
const stamp = (all: All) => Math.max(Date.now(), ...Object.values(all).map((r) => (r?.w || 0) + 1));

export function noteResume(id: string, at: number, n: number, slide: string | null = null): void {
  if (!id || !(n > 1) || !Number.isInteger(at)) return;
  const all = readAll();
  if (at <= 0 || at >= n - 1) { if (!(id in all)) return; delete all[id]; }
  else { if (all[id]?.at === at && all[id]?.n === n && (all[id]?.s ?? null) === slide) return; all[id] = { at, n, w: stamp(all), ...(slide ? { s: slide } : {}) }; }
  writeAll(all);
}
/** Where to resume the deck (n stops now), or null for the beginning: the stop (for its number; held inside the talk where the count changed) and the slide it opens on. */
export function resumeFor(id: string, n: number): { at: number; n: number; slide: string | null } | null {
  const r = readAll()[id];
  if (!r || !Number.isInteger(r.at) || r.at <= 0) return null;
  if (r.s && n > 2) return { at: Math.min(r.at, n - 2), n, slide: r.s };
  return r.n === n && r.at < n - 1 ? { at: r.at, n, slide: null } : null;
}
