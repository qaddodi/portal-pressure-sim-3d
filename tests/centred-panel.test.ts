import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// A card that stands alone in the middle (the title card, the quick check, a chart or plane panel, a case) is centred in the slot the planner gives it (plan.ts centredBox).
// Root cause (4 Dec): the panel keeps the original reading width (app-09 `.pz-rw-*`, `.pz-case`'s 920 cap), a share of its containing box. In the original that box was the screen; here it is the
// planner's slot, so the card came out narrower than the slot and hung from its left edge: the Mac title card 895 px in a 1092 px slot, 98 px left of centre; the quick check 83,
// a plane 136, a chart 106; an iPad on its side 72 to 113; an iPhone on its side 30 to 47 px left in its column; a case 16 px. The deck layer now centres every such card in its
// slot (deck-ui.css, `margin: 0 auto`), and no stylesheet may set a sideways margin on the card itself at a weight that beats it, on any screen.
const walk = (dir: string, out: string[] = []): string[] => {
  for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p, out); else if (p.endsWith('.css')) out.push(p); }
  return out;
};
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const RULES = walk('src').flatMap((file) => [...strip(readFileSync(file, 'utf8')).matchAll(/([^{}@;][^{}]*)\{([^{}]*)\}/g)]
  .flatMap((m) => m[1]!.split(/,(?![^(]*\))/).map((sel) => ({ file, sel: sel.trim().replace(/\s+/g, ' '), body: m[2]! }))));
/** Classes, attributes and pseudo-classes in a selector (the middle number of its specificity; :where() counts nothing, :is()/:not() count their argument). */
const weight = (sel: string) => {
  const s = sel.replace(/:where\([^()]*(\([^()]*\)[^()]*)*\)/g, '').replace(/::[\w-]+/g, '');
  return (s.match(/\.[\w-]+|\[[^\]]*\]|:(?!is\(|not\()[\w-]+/g) ?? []).length;
};
const DECK = '.deck-ui.pz .dk-card.pz-panel';

test('the deck layer centres a lone card in its slot', () => {
  const own = RULES.filter((r) => r.file.endsWith('deck-ui.css') && r.sel === DECK);
  assert.ok(own.length, 'deck-ui.css places the lone card');
  assert.ok(own.some((r) => /(^|;)\s*margin:\s*0 auto\s*(;|$)/.test(r.body)), 'margin: 0 auto (centred in the planner\'s slot)');
  assert.ok(RULES.some((r) => r.file.endsWith('deck-ui.css') && r.sel === '.deck-ui.pz .dk-card.pz-case' && /margin:\s*0 auto/.test(r.body)), 'a case too');
});

test('no stylesheet hangs a lone card from one side of its slot', () => {
  const sideways = /(^|;)\s*margin(-left|-right|-inline|-inline-start|-inline-end)?\s*:/;
  const bad = RULES.filter((r) => /\.pz-(panel|case)(\[[^\]]*\]|:[\w-]+(\([^)]*\))?|\.[\w-]+)*$/.test(r.sel) && sideways.test(r.body)
    && !(r.file.endsWith('deck-ui.css') && r.sel.startsWith('.deck-ui.pz .dk-card.'))
    && weight(r.sel) >= weight(DECK))
    .map((r) => `${r.file}: ${r.sel}`);
  assert.deepEqual(bad, [], 'a sideways margin on the card that would beat the deck layer\'s centring');
});
