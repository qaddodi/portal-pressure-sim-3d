// One chosen look per part (UI production audit, 2 Dec 2026, cause 1; owner: "I agree with everything"). "This one is chosen" was painted seven ways by the features' own
// stylesheets (an accent wash, a raised part, an ink fill, a grey wash, a heavier word, an underline, an accent-ringed tile). The parts of src/ui/surface/ own it now: Row
// (weight and a check), Choice (weight), the switch, and the button system's Seg. This test counts, per stylesheet, the rules that paint a chosen state (a selector on
// aria-pressed/selected/checked="true", aria-current, data-on or .on that sets a fill, ink, edge, ring, weight or underline) outside those parts' sheets, and holds each
// count to tests/chosen-paint-allow.json, a frozen allowance (scripts/frozen.mjs) that only goes down as surfaces move onto the parts. A new file may have none.
// `CHOSEN_PAINT_UPDATE=1 node --test tests/chosen-paint.test.ts` writes the lower counts after a move.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** The sheets that may paint a chosen state: the parts' own. */
export const OWNERS = new Set(['src/ui/surface/row.css', 'src/ui/surface/switch.css', 'src/ui/surface/choice.css', 'src/ui/surface/seg.css', 'src/ui/surface/button.css']);
const STATE = /\[aria-(pressed|selected|checked)=["']?true["']?\]|\[aria-current|\[data-on|\.on(?![\w-])/;
const PAINT = /(^|;|\{)\s*(background(-color)?|color|border(-color)?|box-shadow|font-weight|text-decoration(-color|-line)?|outline)\s*:/;

/** The rules in a stylesheet that paint a chosen state (comments blanked; innermost blocks, so a rule inside @media counts once). Pure. */
export function chosenPaintRules(css: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const out: string[] = [];
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1]!.trim(), body = m[2]!;
    if (sel.startsWith('@') || !STATE.test(sel)) continue;
    if (PAINT.test(`;${body}`)) out.push(sel.replace(/\s+/g, ' ').slice(0, 160));
  }
  return out;
}

const walk = (dir: string, acc: string[] = []): string[] => {
  for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p, acc); else if (p.endsWith('.css')) acc.push(p.replace(/\\/g, '/')); }
  return acc;
};
const ALLOW = 'tests/chosen-paint-allow.json';

test('a pure reading: which rules paint a chosen state', () => {
  assert.equal(chosenPaintRules('.a[aria-pressed="true"] { background: red; }').length, 1);
  assert.equal(chosenPaintRules('.a.on { opacity: 1; }').length, 0, 'not paint');
  assert.equal(chosenPaintRules('@media (hover: hover) { .lens.on:hover { background: blue; } }').length, 1, 'inside @media, once');
  assert.equal(chosenPaintRules('.online { color: red; }').length, 0, '.online is not .on');
  assert.equal(chosenPaintRules('/* .x[aria-checked="true"] { color: red } */').length, 0, 'comments are not rules');
});

test('chosen-state paint stays in the parts of src/ui/surface/ (the allowance only goes down)', () => {
  const counts: Record<string, number> = {};
  for (const f of walk('src')) { if (OWNERS.has(f)) continue; const n = chosenPaintRules(readFileSync(f, 'utf8')).length; if (n) counts[f] = n; }
  const allow = JSON.parse(readFileSync(ALLOW, 'utf8')) as Record<string, number>;
  if (process.env.CHOSEN_PAINT_UPDATE) {
    const next: Record<string, number | string> = { _note: 'frozen (scripts/frozen.mjs): per stylesheet, the rules that paint a chosen state outside src/ui/surface/; only goes down' };
    for (const [f, n] of Object.entries(counts).sort()) next[f] = Math.min(n, allow[f] ?? n);
    writeFileSync(ALLOW, `${JSON.stringify(next, null, 1)}\n`);
    return;
  }
  for (const [f, n] of Object.entries(counts)) {
    assert.ok(n <= (allow[f] ?? 0), `${f}: ${n} rules paint a chosen state (allowed ${allow[f] ?? 0}). Use Row, Choice, the switch or Seg (src/ui/surface/) instead:\n  ${chosenPaintRules(readFileSync(f, 'utf8')).join('\n  ')}`);
  }
  // (and a count that fell must be written down, so the allowance follows it down)
  for (const [f, n] of Object.entries(allow)) if (!f.startsWith('_')) assert.ok((counts[f] ?? 0) >= n, `${f}: now ${counts[f] ?? 0}, allowance ${n}: run CHOSEN_PAINT_UPDATE=1 node --test tests/chosen-paint.test.ts`);
});
