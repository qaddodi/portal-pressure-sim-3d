// The treatment menu, owner's pick B "names on the chart" (2 Dec 2026): every place on the chart named once, beside its cluster, clear of every other name and dot, inside the plot,
// at every card width and in every look; two results on one spot named together; the cut-offs marked on their own axes; the shaded panel holding the axis and its name.
// The numbers are the model's for the Summary slide of Encephalopathy and Choose a treatment (the capture of 2 Dec), where two pairs of results land on one spot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { menuFrame, menuNames, type MenuDot } from '../src/ui/charts/menu/frame.ts';
import { MENU } from '../src/ui/charts/menu/menu-pure.generated.js';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { ctxOf, judge } from './charts-helpers.ts';
import type { CircleShape, LineShape, RectShape, TextShape } from '../src/ui/charts/scene.ts';

const short = Object.fromEntries((MENU as { id: string; name: string; short?: string }[]).map((m) => [m.id, m.short ?? m.name]));
const name = Object.fromEntries((MENU as { id: string; name: string }[]).map((m) => [m.id, m.name]));
// (stent: the treatment puts in a shunt the gradient is read across after, so the 12 stands as its target: ruling Q11 A)
const STENT = new Set(['tips8', 'tips10', 'mesocaval', 'portocaval']);
const R = (id: string, ppg: number, shunt: number): MenuDot => ({ id, name: name[id]!, short: short[id]!, ppg, shunt, stent: STENT.has(id) });
// (the model's shunted shares for Choose a treatment and the Encephalopathy menu, 4 Dec 2026: none 54%, propranolol 53, carvedilol 49, embolization 53, TIPS 8 mm 81, TIPS 10 mm 84, DSRS 60, mesocaval 84, portocaval 76; the PPGs of the 2 Dec capture)
const DOTS = [R('propranolol', 15.5, 0.53), R('carvedilol', 13.9, 0.49), R('pse', 16.8, 0.53), R('tips8', 9.5, 0.81),
  R('tips10', 8.1, 0.84), R('warren', 16.7, 0.60), R('mesocaval', 7.5, 0.84), R('portocaval', 3.0, 0.76)];
const BASE = { ppg: 17.8, shunt: 0.54 };
const SPEC = { dots: DOTS, base: BASE, baseLabel: 'No treatment' };
const SIZES = [[300, 'phone-portrait'], [350, 'phone-portrait'], [370, 'desktop'], [532, 'desktop'], [790, 'tablet-portrait']] as const;
const segDist = (g: readonly number[], x: number, y: number) => {
  const [ax, ay, bx, by] = g as [number, number, number, number], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
  return Math.hypot(ax + t * dx - x, ay + t * dy - y);
};
const hit = (a: number[], b: number[]) => a[0]! < b[2]! && a[2]! > b[0]! && a[1]! < b[3]! && a[3]! > b[1]!;

test('every place on the chart is named once, clear of every other name and every dot, inside the plot, at every width and look', () => {
  for (const look of LOOK_IDS) for (const [w, dev] of SIZES) {
    const c = ctxOf(look, w, dev), at = `${look} ${w}`;
    const n = menuNames(SPEC, c);
    assert.ok(n.ok, `${at}: the names do not all stand clear`);
    assert.equal(n.placed.length, n.groups.length, `${at}: one name for each place`);
    const dots = n.groups.flatMap((g) => g.ms.map((m) => [m.x - m.r, m.y - m.r, m.x + m.r, m.y + m.r]));
    n.placed.forEach((p, i) => {
      for (const q of n.placed.slice(i + 1)) assert.ok(!hit(p.box, q.box), `${at}: "${p.lines[0]!.s}" covers "${q.lines[0]!.s}"`);
      for (const d of dots) assert.ok(!hit(p.box, d), `${at}: "${p.lines[0]!.s}" covers a dot`);
      // (and its leader runs through no other place's dot: it would read as naming that dot; UI review 4 Dec, B-20, Propranolol through Carvedilol at 532 px)
      if (p.lead) n.groups.forEach((g, k) => { if (k !== p.i) for (const m of g.ms) assert.ok(segDist(p.lead!, m.x, m.y) >= m.r + 1, `${at}: "${p.lines[0]!.s}"'s leader runs through a dot`); });
      assert.ok(p.box[0] >= n.G.L - 1 && p.box[2] <= n.G.R + 1 && p.box[1] >= n.G.T - 0.6 * c.type.sm - 1 && p.box[3] <= n.G.B + 1, `${at}: "${p.lines[0]!.s}" leaves the plot`);
    });
    judge(menuFrame(SPEC, c).frame, look);
  }
});

test('two results on one spot are one place, named together (Propranolol and Embolization at 53%; TIPS 10 mm and Mesocaval at 84%), never as two words fighting for it', () => {
  const n = menuNames(SPEC, ctxOf('dark', 532, 'desktop'));
  const words = n.placed.map((p) => p.lines.map((l) => l.s).join(' '));
  assert.equal(n.short, false, 'a wide card keeps the full names');
  assert.ok(words.some((s) => s.includes('Propranolol') && s.includes('Splenic embolization')), words.join(' | '));
  assert.ok(words.some((s) => s.includes('TIPS, 10 mm') && s.includes('Mesocaval shunt')), words.join(' | '));
  assert.equal(n.groups.length, DOTS.length + 1 - 2);
  const phone = menuNames(SPEC, ctxOf('dark', 350, 'phone-portrait'));
  assert.equal(phone.short, true, 'an iPhone takes the short names');
  assert.ok(phone.placed.some((p) => p.lines.some((l) => l.s === 'Propranolol') && p.lines.some((l) => l.s === 'Embolization')), 'the pair at 53% reads "Propranolol · Embolization" on an iPhone');
});

test('no numbered key: the chart carries words, never a number on a dot or a key under the plot', () => {
  const f = menuFrame(SPEC, ctxOf('dark', 370, 'desktop')).frame, G = menuNames(SPEC, ctxOf('dark', 370, 'desktop')).G;
  const words = f.shapes.filter((s): s is TextShape => s.k === 'text');
  for (const t of words) assert.ok(!(t.y > G.B + 3 * G.f), `"${t.s}" stands under the axis's name`);
  assert.ok(!words.some((t) => /^\d+(·\d+)?$/.test(t.s) && t.x > G.L && t.y < G.B), 'no number on a dot');
});

test('the cut-offs are marked on their own axes in the warning colour, and a number they would crowd steps aside', () => {
  for (const [w, dev] of SIZES) {
    const c = ctxOf('dark', w, dev), f = menuFrame(SPEC, c).frame, G = menuNames(SPEC, c).G, fs = c.type.sm;
    const words = f.shapes.filter((s): s is TextShape => s.k === 'text');
    const twelve = words.find((t) => t.s === '12');
    assert.ok(twelve && twelve.x <= G.L && twelve.anchor === 'end', `${w}: 12 stands among the PPG's numbers`);
    // (the shunt's 30, a large shunt, stands among the shunted share's numbers in the warning colour when the axis reaches down to it: a patient with a small shunt)
    const low = menuFrame({ dots: DOTS.map((d, i) => ({ ...d, shunt: 0.12 + 0.09 * i })), base: { ppg: 17.8, shunt: 0.1 }, baseLabel: 'No treatment' }, c).frame.shapes.filter((s): s is TextShape => s.k === 'text');
    const thirty = low.find((t) => t.s === '30');
    const sixty = low.find((t) => t.s === '60')!;
    assert.ok(thirty && Math.abs(thirty.y - sixty.y) < 1, `${w}: 30 stands among the shunted share's numbers`);
    assert.notDeepEqual(thirty!.color, sixty.color, `${w}: the 30 is in the warning colour`);
    const grey = words.filter((t) => t !== twelve && t.x <= G.L && /^\d+$/.test(t.s));
    for (const t of grey) assert.ok(Math.abs(t.y - twelve!.y) >= 1.3 * fs - 0.5, `${w}: ${t.s} crowds the 12`);
    assert.ok(!words.some((t) => /^(PPG|Liver) \d+$/.test(t.s)), `${w}: no cut-off tag over the plot`);
    assert.notDeepEqual(twelve!.color, words.find((t) => t.s === '0' || t.s === '5')!.color, `${w}: the 12 is in the warning colour`);
    // (with no stent on the chart the 12 is no line: the PPG has none before a stent)
    const none = menuFrame({ ...SPEC, dots: DOTS.filter((d) => !d.stent) }, c).frame.shapes.filter((s): s is TextShape => s.k === 'text');
    assert.ok(!none.some((t) => t.s === '12' && t.color === twelve!.color), `${w}: no warning 12 without a stent`);
  }
});

test('the shaded panel holds the plot, the axis, its numbers and its name (it ended above the axis: the key\'s height was taken off twice)', () => {
  for (const [w, dev] of SIZES) {
    const c = ctxOf('dark', w, dev), f = menuFrame(SPEC, c).frame;
    const panel = f.shapes.find((s): s is RectShape => s.k === 'rect')!, bottom = panel.y + panel.h;
    const axis = f.shapes.filter((s): s is LineShape => s.k === 'line').reduce((a, l) => Math.max(a, l.y1, l.y2), 0);
    const name = f.shapes.find((s): s is TextShape => s.k === 'text' && s.s.startsWith('Shunted share of portal blood'))!;
    assert.ok(axis <= bottom && name.y <= bottom, `${w}: the panel ends at ${bottom}, the axis at ${axis}, its name at ${name.y}`);
    assert.equal(f.shapes.filter((s): s is CircleShape => s.k === 'circle').length, DOTS.length + 1, 'a dot for each treatment and the ring, nothing else round');
  }
});
