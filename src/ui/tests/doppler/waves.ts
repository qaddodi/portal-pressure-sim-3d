// A hepatic vein's a, S, v and D waves in the newest settled whole beat (original doppler.js hvWaves): beats are cut at the a-waves (the reversals toward the probe's atrial side); between two,
// the two deepest forward troughs are S (first) and D, v is the turn toward the baseline between them. Read from a lightly smoothed trace; nothing is named when the pattern is not
// triphasic (no clear reversal, or a single forward wave). Only the newest beat whose closing a-wave has settled (the last 0.35 s can still change) is named, so the letters never shift.
export type Wave = [number, number, string];
export type WavePts = [Wave, Wave, Wave, Wave];
const HW_CAP = 4096;

/** Each beat's waves from the record's own beat starts (cardiac phase 0), the newest beat that has run whole.
 *  Inside a beat, from its start to 0.8 of its length (before the a wave), the forward dips are S then D with v
 *  between. The a wave is the highest point in the 0.35 of the previous beat before this start (Abu-Yousef 1992:
 *  S shortly after QRS, v and D after the T wave, a after the P wave). The forward flow just before a start is the
 *  a wave's recovery, so it lies outside both windows and is never named. */
function byBeat(y: Float64Array, T: (i: number) => number, n: number, bot: number, starts: readonly number[]): WavePts | null {
  const ms = [...starts].sort((p, q) => p - q), tEnd = T(n - 1), tBeg = T(0);
  const first = (t: number) => { let i = 0; while (i < n && T(i) < t) i++; return i; };
  for (let k = ms.length - 2; k >= 0; k--) {
    const m0 = ms[k]!, rr = ms[k + 1]! - m0;
    if (rr < 0.3 || rr > 2.5 || ms[k + 1]! > tEnd || m0 - 0.35 * rr < tBeg) continue;
    let a = -1;
    for (let i = first(m0 - 0.35 * rr); i < n && T(i) < m0; i++) if (a < 0 || y[i]! > y[a]!) a = i;
    if (a < 0 || y[a]! <= bot * 0.15) continue;
    const dip: number[] = [], end = first(m0 + 0.8 * rr);
    // (a dip counts against this beat's own deepest forward flow: the breath makes one beat's waves a fifth of another's)
    let lo = 0; for (let i = first(m0); i < end; i++) lo = Math.min(lo, y[i]!);
    for (let i = Math.max(1, first(m0)); i < Math.min(end, n - 1); i++) {
      if (!(y[i]! < lo * 0.25 && y[i]! <= y[i - 1]! && y[i]! <= y[i + 1]!)) continue;
      if (dip.length && T(i) - T(dip[dip.length - 1]!) < 0.12) { if (y[i]! < y[dip[dip.length - 1]!]!) dip[dip.length - 1] = i; } else dip.push(i);
    }
    if (dip.length < 2) continue;
    const s0 = dip[dip.length - 2]!, d0 = dip[dip.length - 1]!;
    let v = s0 + 1;
    for (let i = s0 + 1; i < d0; i++) if (y[i]! > y[v]!) v = i;
    return [[T(a), y[a]!, 'a'], [T(s0), y[s0]!, 'S'], [T(v), y[v]!, 'v'], [T(d0), y[d0]!, 'D']];
  }
  return null;
}

/** The four waves of the newest settled beat between t0 and t1 in the record `buf` ([[t, v], …]), signed by `sgn` for the display; null when no beat can be named.
 *  `starts`: the record's beat starts (cardiac phase 0), when it has them: S and D are then read inside each beat, after its start (see byBeat); without them the beat is cut between two a waves. */
export function hvWaves(buf: readonly (readonly number[])[], t0: number, t1: number, sgn: number, starts?: readonly number[] | null): WavePts | null {
  let i0 = 0; while (i0 < buf.length && buf[i0]![0]! < t0) i0++;
  let n = 0; while (i0 + n < buf.length && buf[i0 + n]![0]! <= t1) n++;
  if (n < 12 || n > HW_CAP) return null;
  const y = new Float64Array(n), A: number[] = [], T = (i: number) => buf[i0 + i]![0]!;
  for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { s += sgn * buf[i0 + j]![1]!; m++; } y[i] = s / m; }
  let top = -Infinity, bot = Infinity;   // (top: the biggest reversal, which has to exist)
  for (let i = 0; i < n; i++) { if (y[i]! > top) top = y[i]!; if (y[i]! < bot) bot = y[i]!; }
  if (top < 0.5 || bot > -5) return null;
  if (starts && starts.length >= 2) return byBeat(y, T, n, bot, starts);
  const ext = (i: number, s2: number) => s2 * y[i]! >= s2 * y[i - 1]! && s2 * y[i]! >= s2 * y[i + 1]!;
  // An a-wave: the highest point within 0.3 s either side, at or near the baseline.
  const crest = (i: number) => {
    const ti = T(i);
    for (let j = i - 1; j >= 0 && ti - T(j) < 0.3; j--) if (y[j]! > y[i]!) return false;
    for (let j = i + 1; j < n && T(j) - ti < 0.3; j++) if (y[j]! > y[i]!) return false;
    return true;
  };
  for (let i = 1; i < n - 1; i++) if (y[i]! > bot * 0.15 && ext(i, 1) && crest(i) && (!A.length || T(i) - T(A[A.length - 1]!) > 0.35)) A.push(i);
  const tEnd = T(n - 1) - 0.35;
  for (let b = A.length - 2; b >= 0; b--) {
    if (T(A[b + 1]!) > tEnd) continue;
    const low: number[] = [];
    for (let i = A[b]! + 1; i < A[b + 1]!; i++) if (y[i]! < bot * 0.25 && ext(i, -1)) low.push(i);
    // Keep the deepest trough of each dip (troughs closer than 0.12 s are one wave), then the last two dips of the beat.
    const dip: number[] = [];
    for (const i of low) {
      if (dip.length && T(i) - T(dip[dip.length - 1]!) < 0.12) { if (y[i]! < y[dip[dip.length - 1]!]!) dip[dip.length - 1] = i; } else dip.push(i);
    }
    if (dip.length < 2) continue;
    // The beat reads backwards from its end (Abu-Yousef 1992: a systolic wave shortly after QRS, v, a diastolic wave
    // after the T wave, then the a wave): D is the last forward wave before the next a wave, S the one before it, v
    // the turn between them. Earlier forward flow is the a wave's own recovery (the rebound just after the reversal,
    // before the beat's QRS; the model's is 0.05 s before the beat starts and taller than S in five of seven beats),
    // never S. The two DEEPEST dips named that rebound S and the real S "D": the S to D gap read 0.17 s on a replay.
    const two0 = dip[dip.length - 2]!, two1 = dip[dip.length - 1]!;
    let v = two0 + 1;   // v: the turn toward the baseline between S and D (the highest point between their troughs)
    for (let i = two0 + 1; i < two1; i++) if (y[i]! > y[v]!) v = i;
    return [[T(A[b]!), y[A[b]!]!, 'a'], [T(two0), y[two0]!, 'S'], [T(v), y[v]!, 'v'], [T(two1), y[two1]!, 'D']];
  }
  return null;
}

/**
 * Where the four wave letters (a, S, v, D, in time order) stand across the trace: each at its wave's own x, moved
 * apart where two would touch (a letter is `gap` px wide with its halo). On a short sweep a beat's waves are only a
 * few pixels apart, so the letters printed over one another (iPhone 05.5, 05.8.2); a clump spreads about its middle
 * and the row slides back inside [lo, hi]. Pure arithmetic.
 */
export function spreadLetters(xs: readonly number[], gap: number, lo: number, hi: number): number[] {
  const n = xs.length, out = xs.map((x) => Math.min(hi, Math.max(lo, x)));
  if (n < 2) return out;
  if (hi - lo < gap * (n - 1)) return out.map((_, i) => lo + ((hi - lo) * i) / (n - 1));
  // the least total move that gives every neighbour `gap`: x_i - i*gap made non-decreasing by pooling adjacent violators, then put back
  const blocks: { sum: number; n: number }[] = [];
  out.forEach((x, i) => {
    blocks.push({ sum: x - i * gap, n: 1 });
    while (blocks.length > 1 && blocks[blocks.length - 2]!.sum / blocks[blocks.length - 2]!.n > blocks[blocks.length - 1]!.sum / blocks[blocks.length - 1]!.n) {
      const b = blocks.pop()!, a = blocks.pop()!; blocks.push({ sum: a.sum + b.sum, n: a.n + b.n });
    }
  });
  let i = 0;
  for (const b of blocks) for (let j = 0; j < b.n; j++, i++) out[i] = b.sum / b.n + i * gap;
  const d = Math.max(0, lo - out[0]!) - Math.max(0, out[n - 1]! - hi);
  return out.map((x) => x + d);
}
