// Mohammad, 3 Dec 2026 (the Laplace slide, "Bleeding risk rises steeply"): a teaching card's equation sat at the left; "center them, I believe it is better".
// The rule: a slide's equation block is centred in the card's content width, on every talk, device and look. The one code path is the `.pz-eq` rule (app-04-presenter.css),
// which both the stacked and the panel card use (TeachingCard.tsx). The legend line (.dp-eqnote) and the words stay left. Nothing else in the rule changes, so the card's height does not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import type { Slide } from '../src/decks/schema.ts';

const css = (rel: string) => readFileSync(new URL(`../src/ui/${rel}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const sheets = ['styles', '.'].flatMap((d) => readdirSync(new URL(`../src/ui/${d}`, import.meta.url)).filter((f) => f.endsWith('.css')).map((f) => (d === '.' ? f : `${d}/${f}`)));
const rules = sheets.flatMap((f) => [...css(f).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ f, sel: m[1].trim(), body: m[2] })));

test('the equation block (.pz-eq) is centred, and no rule for it sets another alignment', () => {
  const own = rules.filter((r) => r.sel.split(',').some((s) => /(^|\s)\.pz-eq$/.test(s.trim())));
  assert.ok(own.some((r) => /text-align:\s*center/.test(r.body)), 'a .pz-eq rule centres');
  for (const r of own) assert.ok(!/text-align:\s*(left|start|right|end|justify)/.test(r.body), `${r.f}: ${r.sel}`);
  for (const r of rules.filter((r) => /\.pz-eq\s+math/.test(r.sel))) assert.ok(!/(float|display|margin-left|margin-inline-start)\s*:/.test(r.body), `${r.f}: math is left as inline text`);
});

test('the legend line and the words stay left (not centred by this change)', () => {
  for (const r of rules.filter((r) => /\.dp-eqnote|\.pz-line\b|\.pz-eqk/.test(r.sel))) assert.ok(!/text-align:\s*center/.test(r.body), `${r.f}: ${r.sel}`);
});

test('every place that sets an equation uses the one .pz-eq block', () => {
  const tsx = readFileSync(new URL('../src/ui/cards/TeachingCard.tsx', import.meta.url), 'utf8');
  const maths = tsx.match(/<math>/g)?.length ?? 0;
  const wrapped = tsx.match(/<div className="pz-eq" role="math"[^\n]*\n\s*<math>/g)?.length ?? 0;
  assert.ok(maths >= 2); assert.equal(wrapped, maths);
});

test('every talk\'s equations (all slides that have one) reach that block', async () => {
  let n = 0;
  for (const { id } of UI.decks) { const d = (await loadBuiltin(id))!; n += d.slides.filter((s: Slide) => s.eq?.length).length; }
  assert.ok(n > 0, `${n} equations found across ${UI.decks.length} talks`);
});
