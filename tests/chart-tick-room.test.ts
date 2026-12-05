// One tick rule for every chart (root-cause audit, 5 Dec 2026): capture review S5 (4 Dec) gave the flow-time charts 22 px between ticks on a phone, and only
// them; the trace, the change-from-healthy and the all-patients charts each thinned their ticks by a rule of their own (1.2 or 1.15 times the type, or
// never), so their ticks stood 14 to 20 px apart on a phone. Every chart now steps its ticks by axes.ts tickStep, held to TICK_PITCH_MIN. This walks every
// chart specimen at the phone and Mac widths and finds each axis by its labels: a column of numbers at one x, evenly stepped in value and in place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARTS } from '../src/ui/charts/registry.ts';
import { TICK_PITCH_MIN, tickStep } from '../src/ui/charts/axes.ts';
import { ctxOf } from './charts-helpers.ts';

const NUM = /^[−-]?\d+(?:\.\d+)?%?$/;
const val = (s: string) => Number(s.replace('−', '-').replace('%', ''));
type T = { s: string; x: number; y: number; anchor?: string; rot?: number };

/** The axes of a frame: runs of three or more number labels at one x and anchor, each step the same in value and in place. */
export function axesOf(texts: readonly T[]): { values: number[]; pitch: number }[] {
  const cols = new Map<string, T[]>();
  for (const t of texts) if (!t.rot && NUM.test(t.s.trim())) { const k = `${t.anchor ?? 'start'}:${Math.round(t.x)}`; cols.set(k, [...(cols.get(k) ?? []), t]); }
  const out: { values: number[]; pitch: number }[] = [];
  for (const c of cols.values()) {
    const s = [...c].sort((a, b) => a.y - b.y);
    let run: T[] = [];
    const flush = () => { if (run.length >= 3) out.push({ values: run.map((t) => val(t.s)), pitch: Math.abs(run[1]!.y - run[0]!.y) }); run = []; };
    for (const t of s) {
      if (run.length < 2) { run.push(t); continue; }
      const a = run[run.length - 2]!, b = run[run.length - 1]!;
      const even = Math.abs((t.y - b.y) - (b.y - a.y)) < 1.5 && Math.abs((val(t.s) - val(b.s)) - (val(b.s) - val(a.s))) < 1e-6;
      if (even) run.push(t); else { flush(); run = [b, t]; }
    }
    flush();
  }
  return out;
}

test('tickStep takes the finest step whose ticks stand TICK_PITCH_MIN apart, else the coarsest', () => {
  assert.equal(TICK_PITCH_MIN, 22);
  assert.equal(tickStep(5, [2, 4, 5, 10]), 5, '2 units are 10 px, 4 are 20, 5 are 25');
  assert.equal(tickStep(20, [2, 4, 5, 10]), 2);
  assert.equal(tickStep(1, [2, 4, 5, 10]), 10, 'none is enough: the coarsest');
});

test('the finder reads an axis and leaves a column of values that is not one alone', () => {
  const ax = axesOf([{ s: '0', x: 30, y: 100, anchor: 'end' }, { s: '5', x: 30, y: 80, anchor: 'end' }, { s: '10', x: 30, y: 60, anchor: 'end' }, { s: '200', x: 90, y: 10 }, { s: '55', x: 90, y: 60 }, { s: '0', x: 90, y: 70 }]);
  assert.deepEqual(ax, [{ values: [10, 5, 0], pitch: 20 }]);
});

test('no chart\'s ticks stand closer than TICK_PITCH_MIN, for every chart specimen, at the phone and Mac widths', () => {
  const bad = new Map<string, string>();
  let seen = 0;
  for (const [dev, ws] of [['phone-portrait', [280, 326, 360, 396]], ['phone-landscape', [280, 310, 330]], ['desktop', [300, 420, 540]]] as const) {
    for (const w of ws) for (const k of CHARTS) for (const sp of k.specimens) {
      const f = sp.build(ctxOf('light', w, dev as 'desktop'));
      for (const a of axesOf(f.shapes.filter((s): s is typeof s & T => s.k === 'text') as T[])) {
        seen++;
        const id = `${k.kind}/${sp.id}`;
        if (a.pitch < TICK_PITCH_MIN - 0.5 && !bad.has(id)) bad.set(id, `${dev} ${w}: ticks ${a.values.join(' ')} stand ${a.pitch.toFixed(1)} px apart`);
      }
    }
  }
  assert.ok(seen > 100, `${seen} axes read`);
  assert.deepEqual([...bad].map(([k, v]) => `${k}: ${v}`), []);
});
