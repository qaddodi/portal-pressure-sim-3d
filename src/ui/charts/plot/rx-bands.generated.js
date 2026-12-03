// Copied from the 2D app's src/ui/rx-bands.js at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// @ts-nocheck
// Treatment bands on the over-time charts (deck visuals V26, package B): a slide's tool { kind: 'trace', bands: [...] } or
// { kind: 'flowtime', bands: [...] } shades the time points while each named treatment was on, named once at its start, so
// a fall in the line lines up with what caused it. A chart with no bands is drawn exactly as before.
// (No imports: the runs load in Node for the unit tests.)

// key → [name, whether a state's params have it on, colour token]
export const RX = {
  carvedilol: ['Carvedilol', (p) => !!p?.drugs?.carvedilol, '--s3'],
  propranolol: ['Propranolol', (p) => !!p?.drugs?.propranolol, '--s3'],
  terlipressin: ['Terlipressin', (p) => !!p?.drugs?.terlipressin, '--s4'],
  octreotide: ['Octreotide', (p) => !!p?.drugs?.octreotide, '--s4'],
  anticoag: ['Anticoagulation', (p) => !!p?.anticoag, '--s7'],
  diuretics: ['Diuretics', (p) => !!p?.diuretics, '--s1'],
  tips: ['TIPS', (p) => !!p?.tips?.on, '--s2'],
  dips: ['DIPS', (p) => !!p?.dips?.on, '--s2'],
};

/** The bands a tool asks for, known keys only, each once, in its order. */
export const bandKeys = (t) => [...new Set((Array.isArray(t?.bands) ? t.bands : []).filter((k) => Object.hasOwn(RX, k)))];

/** Each band's runs over a series of states (their params, in order): [{ key, name, tone, i0, i1 }], one per stretch of
 *  consecutive states with the treatment on, from its first state to its last. */
export function bandRuns(params, keys) {
  const out = [];
  for (const key of keys) {
    const [name, on, tone] = RX[key];
    let i0 = -1;
    params.forEach((p, i) => {
      if (on(p) && i0 < 0) i0 = i;
      if (i0 >= 0 && (!on(p) || i === params.length - 1)) { out.push({ key, name, tone, i0, i1: on(p) ? i : i - 1 }); i0 = -1; }
    });
  }
  return out;
}

/** A run's span on the chart: from halfway back to the state before its first to halfway on to the state after its last,
 *  inside the plot [L, R]. X: a state's x. */
export function bandSpan(run, n, X, L, R) {
  const x0 = run.i0 > 0 ? (X(run.i0 - 1) + X(run.i0)) / 2 : L, x1 = run.i1 < n - 1 ? (X(run.i1) + X(run.i1 + 1)) / 2 : R;
  return [Math.max(L, Math.min(x0, x1)), Math.min(R, Math.max(x0, x1))];
}

