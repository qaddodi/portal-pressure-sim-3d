// A data card's head with readings is set at the left, so its words start at the chart's own left edge: the expand button's room is kept on the button's side only
// (it was padded 28 px on both sides to keep a centred title clear of the button, and the left padding stayed when the head turned left; treatment card capture, 2 Dec).
// (The app's card sets its head in .dk-in, src/ui/deck-ui.css; styles/ keeps 2D's own rules.) The check resolves the head's left padding from the stylesheets' rules in cascade order (later and more specific wins), for a centred head and for one with readings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const files = ['deck-ui.css'].map((f) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
interface Rule { sel: string; decl: Record<string, string>; order: number }
const rules: Rule[] = [];
for (const text of files) for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const decl = Object.fromEntries(m[2]!.split(';').map((d) => d.split(':')).filter((p) => p.length >= 2).map(([k, ...v]) => [k!.trim(), v.join(':').trim()]));
  for (const sel of m[1]!.split(/,(?![^(]*\))/)) rules.push({ sel: sel.trim(), decl, order: rules.length });
}
const spec = (s: string) => (s.match(/\.[\w-]+|\[[^\]]+\]|:has|:not/g) ?? []).length;
/** The head's left padding: the rules for a zoomable head on a wide card, in cascade order, for a head with or without readings. */
function leftPad(readings: boolean): string | undefined {
  const mine = rules.filter((r) => /\.pz\.pz-wide \.pz-data\.pz-zoomable > \.dk-in > \.pz-dh(:has\(> \.pz-hr:not\(\[data-n="0"\]\)\))?$/.test(r.sel) && (readings || !r.sel.includes(':has')));
  let pad: string | undefined;
  for (const r of mine.sort((a, b) => spec(a.sel) - spec(b.sel) || a.order - b.order)) {
    if (r.decl['padding-inline']) pad = r.decl['padding-inline'];
    if (r.decl['padding-left']) pad = r.decl['padding-left'];
  }
  return pad;
}
test('the zoomable head pads its left side only while it is centred; with readings it starts at the chart\'s edge', () => {
  assert.equal(leftPad(false), 'calc(28px / var(--pz-z, 1))', 'a centred title keeps clear of the button on both sides');
  assert.equal(leftPad(true), '0', 'a head with readings starts at the left edge');
  const leftSet = rules.find((r) => r.sel === '.pz .pz-data.has-tool > .dk-in > .pz-dh:has(> .pz-hr:not([data-n="0"]))');
  assert.equal(leftSet?.decl['text-align'], 'left', 'a head with readings is set at the left');
});
