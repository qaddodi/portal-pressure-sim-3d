// What followed what (the Chart rethink, direction A, 2 Dec 2026): one change sets off the model's events within seconds. The change is the headline, said once with how many
// followed; what followed is a mark on the axis (or a dot on its own line where it is a drawn cut-off crossed), never a headline of its own, on every width.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { causesOf, FOLLOW_S, type MarkLine } from '../src/ui/bigtime/marks.ts';
import { bigFrame, type BigIn } from '../src/ui/bigtime/frame.ts';
import type { Series } from '../src/ui/bigtime/record.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf } from './charts-helpers.ts';

const S = 1 / 86400;
const ch = (id: number, at: number, label: string): MarkLine => ({ id, day: Math.floor(at), at, label, tone: 'change', kind: 'change' });
const ev = (id: number, at: number, label: string, code?: string): MarkLine => ({ id, day: Math.floor(at), at, label, tone: 'danger', kind: 'event', ...(code ? { code } : {}) });
// Mohammad's run: Cirrhosis 100% at 2:30 and the eight events it raised within 27 s; a day later, Ascites forming on its own
const C = 150 * S;
const LINES: MarkLine[] = [
  ch(1, C, 'Cirrhosis 100%'), ev(2, C + 3 * S, 'Intrahepatic portal branches reversed'), ev(3, C + 5 * S, 'Hepatofugal flow in the portal vein'), ev(4, C + 8 * S, 'Splenic vein flow reversed'),
  ev(5, C + 10 * S, 'SMV flow reversed'), ev(6, C + 12 * S, 'Clinically significant portal hypertension', 'CSPH'), ev(7, C + 16 * S, 'Bleeding more likely', 'BLEED_RISK'),
  ev(8, C + 19 * S, 'Liver hypoperfusion'), ev(9, C + 27 * S, 'Portal vein stasis'), ev(10, 1.5, 'Ascites forming'),
];

test('the rule: a change and the events within FOLLOW_S after it are one cause; an event long after stands on its own', () => {
  const cs = causesOf(LINES);
  assert.equal(cs.length, 2);
  assert.equal(cs[0]!.head.label, 'Cirrhosis 100%');
  assert.equal(cs[0]!.follows.length, 8);
  assert.equal(cs[1]!.head.label, 'Ascites forming');
  assert.equal(causesOf([ev(1, 0, 'A'), ev(2, (FOLLOW_S - 1) * S, 'B'), ev(3, (FOLLOW_S + 5) * S, 'C')]).length, 2, 'a lone event is a cause; what it set off follows it');
});

const days: Series = { x: [0, 1, 2], y: [8, 30, 30] }, hv: Series = { x: [0, 1, 2], y: [2.5, 26, 26] };
const inp = (o: Partial<BigIn> = {}): BigIn => ({ series: { pv: days, hvpg: hv }, hvpg: hv, on: ['pv', 'hvpg'], lines: LINES, meds: [], full: [0, 2], win: [0, 310 * S], cursor: null, h: 560, ...o });
const texts = (f: ReturnType<typeof bigFrame>) => f.frame.shapes.filter((s): s is TextShape => s.k === 'text').map((t) => t.s);

test('the change is said once with what followed counted; what followed is never a headline, at every width', () => {
  for (const w of [320, 390, 560, 760, 1024, 1340]) {
    const f = bigFrame(inp(), ctxOf('dark', w)), ws = texts(f).join(' | ');
    assert.ok(ws.includes('Cirrhosis 100%'), `${w}: the change is said`);
    assert.ok(/8 followed|\+8/.test(ws), `${w}: how many followed (${ws})`);
    for (const l of LINES.slice(1, 9)) assert.ok(!ws.includes(l.label), `${w}: "${l.label}" is a mark, not a headline`);
  }
});

test('one full-height line for the cause; what followed is a mark on the axis, and a drawn cut-off crossed is a dot on its own line', () => {
  const f = bigFrame(inp(), ctxOf('light', 1024)), g = f.geo;
  const xc = g.X(C);
  const tall = f.frame.shapes.filter((s) => s.k === 'line' && Math.abs(s.x1 - s.x2) < 1e-6 && s.y2 - s.y1 > 40 && s.x1 > g.X(C + 1 * S) && s.x1 < g.X(C + 30 * S));
  assert.equal(tall.length, 0, 'no full-height line for what followed');
  assert.ok(f.frame.shapes.some((s) => s.k === 'line' && Math.abs(s.x1 - xc) < 1e-6 && s.y2 - s.y1 > 40), 'the cause has its line');
  const axisMarks = f.frame.shapes.filter((s) => s.k === 'line' && s.y1 > g.bottom && s.y2 <= g.bottom + 9 && s.x1 > xc && s.x1 < g.X(C + 30 * S));
  assert.equal(axisMarks.length, 6, 'six marks on the axis');
  const dots = f.frame.shapes.filter((s) => s.k === 'circle' && (Math.abs(s.cx - g.X(C + 12 * S)) < 1e-6 || Math.abs(s.cx - g.X(C + 16 * S)) < 1e-6));
  assert.equal(dots.length, 2, 'CSPH and Bleeding more likely are dots on the HVPG line');
});

test('a crowd of changes in a minute never stands more than three rows over the lanes, on every width and height', () => {
  const S = 1 / 86400;
  const lines: MarkLine[] = Array.from({ length: 9 }, (_, i) => ({ id: i + 1, at: (10 + i * 6) * S, day: 0, label: `Change number ${i + 1} made`, kind: 'change', tone: 'change' }));
  for (const w of [560, 760, 1340]) for (const h of [420, 640, 900]) {
    const f = bigFrame({ series: {}, hvpg: null, on: [], lines, meds: [], full: [0, 120 * S], win: [0, 120 * S], cursor: null, h }, ctxOf('dark', w));
    const ys = new Set(f.frame.shapes.filter((s) => s.k === 'text' && /^Change number/.test(s.s)).map((s) => Math.round((s as TextShape).y)));
    assert.ok(ys.size <= 3, `${w}x${h}: ${ys.size} rows`);
  }
});

test('words never take the lines\' room (owner\'s iPhone, 2 Dec: rotated labels left no lane at all): a crowd of causes keeps every chosen lane the box held without them, on every phone and card size', () => {
  // the owner's 120 day case: changes over months, each far from the last, so each is a cause with its own label
  const labels = ['Clinically significant portal hypertension', 'Endoscopy', 'Esophageal varix ruptured', 'Bleeding controlled by banding', 'Carvedilol', 'Octreotide stopped', 'TIPS 10 mm', 'Ascites forming'];
  const many = labels.map((l, i) => ch(i + 1, 5 + i * 9, l));
  const days: Series = { x: Array.from({ length: 121 }, (_, i) => i), y: Array.from({ length: 121 }, (_, i) => 8 + (i % 9)) };
  const base = (lines: MarkLine[], w: number, h: number, on: string[]) =>
    bigFrame({ series: { pv: days, wedge: days, asc: days }, hvpg: days, on, lines, meds: [], full: [0, 120], win: [0, 120], cursor: null, h }, ctxOf('dark', w)).geo;
  for (const w of [320, 375, 390, 430, 760, 1340]) for (const h of [220, 260, 340, 480]) for (const on of [['pv'], ['pv', 'hvpg'], ['pv', 'hvpg', 'asc']]) {
    const bare = base([], w, h, on), told = base(many, w, h, on);
    assert.equal(told.lanes.length, bare.lanes.length, `${w}x${h} ${on.join('+')}: ${told.lanes.length} lanes with the words, ${bare.lanes.length} without`);
  }
});
