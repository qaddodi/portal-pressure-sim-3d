import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saagLayout, ZONE_WORDS, type Pt } from '../src/ui/charts/saag/model.ts';
import { measure } from '../src/ui/charts/measure.ts';

// The rule, for any set of causes on the plane: a cause's label never stands on another cause's dot, on another label, or on a zone word.
// (Capture, 7 Dec 2026: "Budd–Chiari syndrome" ran across the right heart failure dot, whose own label was pushed off it.)
type Box = { x0: number; x1: number; y0: number; y1: number; t: string };
const over = (a: Box, b: Box) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;
function clashes(W: number, f: number, pts: Pt[]) {
  const L = saagLayout(W, f, measure, pts);
  const words = L.texts.filter((t) => t.look === 'saag.pl' || t.look === 'saag.pls' || t.look === 'saag.ql');
  const sz = { 'saag.pl': Math.max(12, f), 'saag.pls': Math.max(12, 0.85 * f), 'saag.ql': Math.max(12, 0.85 * f) } as Record<string, number>;
  const wt = { 'saag.pl': 600, 'saag.pls': 500, 'saag.ql': 600 } as Record<string, number>;
  const box = (t: (typeof words)[number]): Box => {
    const w = measure(t.t, sz[t.look]!, wt[t.look]!), s = sz[t.look]!;
    const x0 = t.anchor === 'start' ? t.x : t.anchor === 'end' ? t.x - w : t.x - w / 2;
    return { x0, x1: x0 + w, y0: t.y - s * 0.75, y1: t.y + s * 0.2, t: t.t };
  };
  const labels = words.filter((t) => t.look === 'saag.pl');
  const out: string[] = [];
  // (the k-th label is the k-th dot's: the layout draws each dot, then its label)
  labels.forEach((t, k) => {
    const b = box(t);
    L.dots.forEach((d, j) => { if (j !== k && over(b, { x0: d.cx - d.r, x1: d.cx + d.r, y0: d.cy - d.r, y1: d.cy + d.r, t: 'dot' })) out.push(`"${t.t}" on dot ${j}`); });
    for (const o of words) if (o !== t && !(o.look === 'saag.pls' && Math.abs(o.x - t.x) < 0.01) && over(b, box(o))) out.push(`"${t.t}" on "${o.t}"`);
    if (b.x0 < -0.5 || b.x1 > W + 0.5) out.push(`"${t.t}" off the card`);
  });
  return out;
}
const SHORT: Record<string, string> = { 'Budd–Chiari syndrome': 'Budd–Chiari', 'Right heart failure': 'Rt HF' };   // (src/decks/names.ts)
const P = (name: string, saag: number, tp: number, modeled = true): Pt => ({ name, ...(SHORT[name] ? { short: SHORT[name] } : {}), saag, tp, own: false, modeled });
const CARD = (bcs: [number, number], rhf: [number, number]) => [P('Cirrhosis', 2.1, 0.9), P('Budd–Chiari syndrome', ...bcs), P('Right heart failure', ...rhf), P('Peritoneal carcinomatosis', 0.6, 4.2, false)];

test('the capture: Budd–Chiari and right heart failure side by side keep their labels off each other and off each other\'s dot', () => {
  for (const W of [300, 330, 430, 560]) for (const f of [12, 13, 15]) {
    assert.deepEqual(clashes(W, f, CARD([1.7, 2.2], [1.6, 2.9])), [], `${W} px, ${f} px type`);
    assert.deepEqual(clashes(W, f, CARD([1.49, 4.05], [1.36, 4.29])), [], `${W} px, ${f} px type (the engine's 7 Dec numbers)`);
  }
});

test('two causes anywhere in the portal-hypertension half, at any distance, never clash', () => {
  for (const W of [300, 430]) for (let s1 = 1.2; s1 <= 2.8; s1 += 0.4) for (let t1 = 0.4; t1 <= 4.8; t1 += 0.55) for (const [ds, dt] of [[0, 0.3], [-0.1, 0.25], [0.15, 0.6], [-0.2, 1.1], [0.05, -0.4]]) {
    const pts = [P('Budd–Chiari syndrome', s1, t1), P('Right heart failure', s1 + ds, t1 + dt), P('Peritoneal carcinomatosis', 0.6, 4.2, false)];
    assert.deepEqual(clashes(W, 13, pts), [], `${W} px: ${JSON.stringify(pts.map((p) => [p.saag, p.tp]))}`);
  }
  assert.ok(ZONE_WORDS.none.length > 0);
});

// The why lines under the plane stand clear of its axis title (17 Dec review, Ascites Fig. 16 on paper: the first line touched "Ascitic protein, g/dL").
test('the lines under the plane stand a line clear below the axis title, at every width and type size', () => {
  for (const W of [300, 420, 558, 700]) for (const f of [12, 13, 16]) {
    const L = saagLayout(W, f, measure, [], { whys: true });
    const title = L.texts.find((t) => t.t === 'Ascitic protein, g/dL')!, first = L.texts.find((t) => t.look === 'saag.read')!;
    const readPx = Math.max(12, 0.92 * f);
    // (the title's descender to the first line's cap top)
    const gap = (first.y - readPx * 0.72) - (title.y + Math.max(12, 0.92 * f) * 0.22);
    assert.ok(gap >= f * 0.9, `W ${W} f ${f}: only ${gap.toFixed(1)} px between the axis title and the first line`);
  }
});
