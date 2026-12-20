// The per-file text ratchets that used to keep a count in a JSON file (13 Dec 2026): raw size media queries, `!important`, type written in code, and chosen-state paint outside the surface parts.
// Each is a pure count of one file's text; scripts/lint.mjs holds every changed file to the count it had at the fork point with the integration branch (scripts/fork-counts.mjs), so nothing is stored.
import { cssRawQueries, tsRawQueries } from './raw-media.mjs';
import { importantIn } from './css-layers.mjs';
import { JUDGED, codeWeights, emSizes } from './type-in-code.mjs';
import { OWNERS, chosenPaintRules } from './chosen-paint.mjs';
import { commentJudged, commentExcess } from './comment-lines.mjs';

// A hand-written source file is at most FILE_MAX lines (20 Dec 2026, audit L-group): a file over it may not grow, a new file may not start over it.
export const FILE_MAX = 800;
export const fileJudged = (p) => /^src\/.*\.(ts|tsx|js|mjs)$/.test(p) && !p.endsWith('.d.ts') && !p.startsWith('src/engine/') && !/\.(generated|copied)\./.test(p);
export const fileExcess = (t) => Math.max(0, String(t).split('\n').length - (String(t).endsWith('\n') ? 1 : 0) - FILE_MAX);

const isCss = (p) => p.endsWith('.css');
const isSrc = (p) => p.startsWith('src/') && !p.startsWith('src/engine/');

/** { id, applies(path), count(path, text) -> number | { kind: n }, hint } */
export const TEXT_RATCHETS = [
  {
    id: 'raw-media', applies: (p) => isSrc(p) && /\.(css|ts|tsx)$/.test(p) && !p.endsWith('.d.ts') && !/\/(node_modules|debug)\//.test(p),
    count: (p, t) => (isCss(p) ? cssRawQueries(t) : tsRawQueries(t)).length,
    hint: 'name the screen with :where(:root[data-layout="..."]) (src/ui/layout/layout-class.ts); a raw width, height or orientation query is only a fit of one part to its own room',
  },
  { id: 'important', applies: (p) => isSrc(p) && isCss(p) && !p.includes('/node_modules/'), count: (p, t) => importantIn(t), hint: 'let the layer decide (styles/tokens.css) instead of !important' },
  {
    id: 'type-in-code', applies: (p) => JUDGED(p) && /\.(tsx?|m?js|css)$/.test(p),
    count: (p, t) => (isCss(p) ? { em: emSizes(t).length } : { weights: codeWeights(t).length }),
    hint: 'weights 400, 500, 600 and sizes from the role ladder (docs/approved/type.md)',
  },
  { id: 'chosen-paint', applies: (p) => isSrc(p) && isCss(p) && !OWNERS.has(p), count: (p, t) => chosenPaintRules(t).length, hint: 'use Row, Choice, the switch or Seg (src/ui/surface/) instead of painting a chosen state in a feature sheet' },
  {
    id: 'comment-lines', applies: commentJudged, count: (p, t) => commentExcess(t),
    hint: 'a comment says why in two lines; the story of a fix is the commit message, an owner ruling is a line in docs/decisions.md or the feature sheet under docs/approved/ (pointed to from the code), and a push is logged in docs/handoff/',
  },
  { id: 'file-lines', applies: fileJudged, count: (p, t) => fileExcess(t), hint: `a hand-written file is at most ${FILE_MAX} lines: split it along a seam into a sibling file (a folder's index re-exports, so callers do not change)` },
];

/** { path: n | { kind: n } } for a list of { path, text }, a file with no hit left out (the shape judgeRatchet in scripts/css-ratchets.mjs reads). */
export function countText(r, list) {
  const out = {};
  for (const { path, text } of list) {
    if (!r.applies(path)) continue;
    const c = r.count(path, text);
    const some = typeof c === 'number' ? c > 0 : Object.values(c).some((n) => n > 0);
    if (some) out[path] = typeof c === 'number' ? c : Object.fromEntries(Object.entries(c).filter(([, n]) => n > 0));
  }
  return out;
}
