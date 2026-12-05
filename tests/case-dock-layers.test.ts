// While a case plays on the thumb dock, nothing the dock paints over its play row may show under the case bar (5 Dec 2026, iPhone case-stop picture: the dock's frosted face stood under the bar's 66 % glass
// as a second rounded outline in the strip row, caught half faded). The rule: each such layer fades out on the one duration with no delay (so nothing pops, tests/no-pop.test.ts), and the case bar waits
// that duration before it fades in, so the bar and a half-gone layer are never on screen together. A layer added to the dock must be listed here AND in case.css, or this fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCss } from './css-parse.ts';

const css = readFileSync(new URL('../src/ui/case/case.css', import.meta.url), 'utf8');
const rules = parseCss('case.css', css);
const decl = (r: { decls: { prop: string; value: string }[] } | undefined) => new Map(r?.decls.map((d) => [d.prop, d.value]));

/** The dock's own layers: the classes Dock.tsx draws as its direct children. The tab row keeps its card under the bar; everything else leaves. */
const FADE = 'opacity var(--d-small) var(--ease) 0s', FADE_VIS = `${FADE}, visibility 0s linear var(--d-small)`;
const LEAVES = ['.vd-face', '.stage-bar.bottom', '.readouts', '.nb-views'];
const KEEPS = ['.thumb-bar'];
/** Inside a layer above, taken with it by `.nb-views > *`. */
const INSIDE = ['vp-face'];

test('every layer the dock draws fades out together with no delay, and the case bar comes in only after that fade', () => {
  const dock = '.app.thumb.case-on .vdock:not(.mini)';
  const gone = rules.find((r) => r.sel.startsWith(`${dock} > :is(`) && LEAVES.every((c) => r.sel.includes(c)));
  assert.ok(gone, `one rule names every layer: ${LEAVES.join(', ')}`);
  const m = decl(gone);
  assert.equal(m.get('opacity'), '0'); assert.equal(m.get('visibility'), 'hidden'); assert.equal(m.get('transition'), FADE_VIS, 'one duration, no delay, hidden once it is over');
  const face = decl(rules.find((r) => r.sel === `${dock}::before`));
  assert.equal(face.get('opacity'), '0'); assert.equal(face.get('transition'), FADE, 'the dock\'s own ::before');
  const kids = decl(rules.find((r) => r.sel.endsWith(`${dock} > .nb-views > *`)));
  assert.equal(kids.get('opacity'), '0'); assert.equal(kids.get('transition'), FADE, 'the view pill\'s face and buttons: no 0.3 s wait of their own');
  // the bar waits out that fade, so it is never over a layer half gone
  const wait = decl(rules.find((r) => r.sel === '.case-layer[data-thumb] .case-bar[data-on="true"]'));
  assert.equal(wait.get('transition-delay'), 'var(--d-small), var(--d-small), 0s', 'opacity and transform wait one --d-small, visibility none');
});

test('the dock draws nothing that this rule does not name', () => {
  const src = readFileSync(new URL('../src/ui/shell/Dock.tsx', import.meta.url), 'utf8');
  const classes = [...src.matchAll(/<(?:div|span|nav)[^>]*className="([^"]+)"/g)].map((m) => m[1]!.split(/\s+/)[0]!);
  const named = new Set([...LEAVES, ...KEEPS].map((c) => c.replace(/^\./, '').split('.')[0]!).concat(INSIDE));
  for (const c of classes) assert.ok(c === 'vdock' || named.has(c), `Dock.tsx draws .${c}: list it in LEAVES here and in case.css, or in KEEPS if the tab row's card keeps it`);
  // (the components it mounts: the play row, the readouts and the tab row draw the classes above; the stain pill is a .nb-views)
  for (const c of ['vd-face', 'nb-views']) assert.ok(classes.includes(c), `.${c} is drawn by Dock.tsx`);
});
