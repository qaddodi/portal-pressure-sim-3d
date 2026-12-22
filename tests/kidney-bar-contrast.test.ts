// The kidney card's Sodium bar (round 18 C2): every part's words on that part's own fill reach 4.5:1 in every look (Mohammad, 8 Dec 2026, on the dark look: "the text isn't visible against
// the yellow bar"). Root cause: the words inside the bar took the page's --text, light in the dark looks, while the straw fills stay light in every look; the page-wide contrast walk
// (contrast-pairs) judges inks on the card's grounds only, never on a fill. The fills and inks are read from kidney.css, so a new part or a changed colour is judged with no edit here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, ratio, NEED } from '../scripts/contrast-pairs.mjs';
import { parseAst } from 'rolldown/parseAst';

const CSS = readFileSync('src/ui/tests/kidney/kidney.css', 'utf8');
const bar = CSS.match(/\.kd-na-bar \{([^}]*)\}/)![1]!;
const decls = Object.fromEntries([...bar.matchAll(/--(na-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]));
const PARTS = ['other', 'own', 'diu', 'kept'];

test('each part has a fill and an ink in the bar\'s rule, and the sheet paints them', () => {
  for (const p of PARTS) {
    assert.ok(decls[`na-${p}`] && decls[`na-${p}-ink`], `${p}: --na-${p} and --na-${p}-ink`);
    assert.match(CSS, new RegExp(`\\.kd-na-in\\[data-p="${p}"\\] \\{ color: var\\(--na-${p}-ink\\); \\}`), `${p}'s words take its ink`);
    if (p !== 'kept') assert.match(CSS, new RegExp(`\\.kd-na-fill\\[data-p="${p}"\\] \\{ background: var\\(--na-${p}\\); \\}`), `${p}'s fill is its token`);
  }
  assert.ok(bar.trimEnd().endsWith('var(--na-kept);'), 'the retained part is the bar\'s own ground');
});

test('every part\'s words reach 4.5:1 on its fill, in every look', async () => {
  await import('../src/looks/looks.ts');
  const { LOOK_IDS, tokensOfLook } = await import('../src/ui/charts/kit/theme-tokens.js');
  const low: string[] = [];
  for (const look of LOOK_IDS) {
    const vars = { ...Object.fromEntries(Object.entries(tokensOfLook(look)).filter(([, v]) => v != null)), ...decls } as Record<string, string>;
    for (const p of PARTS) {
      const fg = resolve(`var(--na-${p}-ink)`, vars), bg = resolve(`var(--na-${p})`, vars);
      assert.ok(fg && bg, `${look} ${p} resolves`);
      const r = ratio(fg, bg);
      if (r < NEED) low.push(`${look} ${p} ${r}`);
    }
  }
  assert.deepEqual(low, [], `words under ${NEED}:1 on their part of the bar`);
});

test('no words in a kidney picture are faded by an attribute: the MAP floor line read 4.13 : 1 in Soft', () => {
  const file = 'src/ui/tests/kidney/KidneyPane.tsx', faded: string[] = [];
  let words = 0;
  const visit = (n: any): void => {
    if (!n || typeof n.type !== 'string') return;
    const as = n.type === 'JSXOpeningElement' ? n.attributes.find((a: any) => a.name?.name === 'as')?.value?.value : '';
    if (n.type === 'JSXOpeningElement' && (n.name.name === 'text' || as === 'text')) {
      words++;
      for (const a of n.attributes) if (/^(opacity|fillOpacity)$/.test(a.name?.name)) faded.push(`${a.name.name} at ${n.start}`);
    }
    for (const v of Object.values(n)) for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c === 'object') visit(c);
  };
  visit(parseAst(readFileSync(file, 'utf8'), { lang: 'tsx' }));
  assert.ok(words > 3, 'the pictures\' words were read');
  assert.deepEqual(faded, []);
});
