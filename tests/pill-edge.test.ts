// Mohammad, 4 Dec 2026: "THE TIMELINE PILL NEEDS THE OUTLINE LIKE OTHER UI PILLS". Root cause: a pill whose glass is a face (a child painted behind its words, glass.css) loses the outline its own box
// draws (--shadow-pill's hairline), because the face paints over that box. The view pill's face drew the hairline itself; the dock's face (.vd-face, the timeline pill on every device) did not.
// One outline token, --shadow-pill-edge (tokens.css): the pill's own box wears it in --shadow-pill, and every pill face wears it too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const strip = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = (css: string) => [...css.matchAll(/([^{}@;][^{}]*)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! }));
const decl = (body: string, prop: string) => body.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${prop}:`))?.slice(prop.length + 1).trim();

test('the one pill outline is a token, and the pill box\'s own shadow carries it', () => {
  const tok = strip('src/ui/styles/tokens.css');
  const root = rules(tok).filter((r) => r.sel === ':root');
  const edge = root.map((r) => decl(r.body, '--shadow-pill-edge')).find(Boolean);
  assert.equal(edge, 'inset 0 0 0 1px var(--hairline)', 'a 1 px hairline inside the edge');
  const pill = root.map((r) => decl(r.body, '--shadow-pill')).find(Boolean);
  assert.ok(pill?.endsWith('var(--shadow-pill-edge)'), 'the pill box wears the outline token');
});

test('every pill face (the view pill\'s, the timeline pill\'s, the top bar\'s) draws the one outline, since it paints over the pill\'s box', () => {
  const faces: [string, string][] = [['src/ui/glass.css', '.vdock > .vd-face'], ['src/ui/styles/app-10-thumb-dock.css', '.nb-views > .vp-face'],
    ['src/ui/styles/app-07-floating.css', '.tb-id > .tb-face'], ['src/ui/styles/app-07-floating.css', '.sb-right > .tb-face']];
  for (const [file, sel] of faces) {
    const own = rules(strip(file)).filter((r) => r.sel === sel && decl(r.body, 'box-shadow'));
    assert.ok(own.length, `${sel}: a rule gives the face a shadow`);
    for (const r of own) assert.ok(/var\(--shadow-pill(-edge)?\)/.test(decl(r.body, 'box-shadow')!), `${sel}: the face wears the outline token`);
  }
});
