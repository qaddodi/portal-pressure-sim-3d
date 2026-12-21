// Two solvers of A x = b (A row-major, n x n): solveInPlace, dense with partial pivoting, the reference; and solveOnPlan, which
// eliminates only where a fixed list of links can put a number, and hands any system it cannot trust to solveInPlace.

export function solveInPlace(A, b, n) {
  for (let k = 0; k < n; k++) {
    let p = k, max = Math.abs(A[k * n + k]);
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(A[i * n + k]);
      if (v > max) { max = v; p = i; }
    }
    if (!(max > 1e-300) || !Number.isFinite(max)) throw new Error('Singular matrix');   // (a NaN pivot is not below 1e-300: it passed and filled the solution with NaN)
    if (p !== k) {
      for (let j = k; j < n; j++) {
        const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t;
      }
      const t = b[k]; b[k] = b[p]; b[p] = t;
    }
    const pivot = A[k * n + k];
    for (let i = k + 1; i < n; i++) {
      const f = A[i * n + k] / pivot;
      if (f === 0) continue;
      A[i * n + k] = 0;
      for (let j = k + 1; j < n; j++) A[i * n + j] -= f * A[k * n + j];
      b[i] -= f * b[k];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i * n + j] * b[j];
    b[i] = s / A[i * n + i];
  }
  return b;
}

// A multiplier past this sends the system to the pivoting solver: threshold pivoting at its usual 0.1 (a pivot at least a tenth of the largest entry below it).
const MAX_MULTIPLIER = 10;

/** The elimination of an n x n system whose off-diagonal entries lie only at the linked `pairs` ([i, j], either way round), worked out once:
 *  a minimum-degree order (each time the unknown with the fewest neighbours left, the lowest index on a tie), the entries it fills in, and every index the
 *  numbers need. `slot[i * n + j]` is -1 where the pattern holds no entry: the assembly may not write there. The scratch (W, y) is the plan's own, so a
 *  plan may be shared by any number of callers on one thread. `fallbacks` counts the systems handed to solveInPlace. */
export function eliminationPlan(n, pairs) {
  const near = Array.from({ length: n }, () => new Set());
  for (const [i, j] of pairs) {
    if (!(i >= 0 && i < n && j >= 0 && j < n)) throw new RangeError(`eliminationPlan: link ${i}-${j} is outside ${n} unknowns`);
    if (i !== j) { near[i].add(j); near[j].add(i); }
  }
  const order = [], place = new Int32Array(n).fill(-1), rows = [];
  for (let k = 0; k < n; k++) {
    let v = -1;
    for (let i = 0; i < n; i++) if (place[i] < 0 && (v < 0 || near[i].size < near[v].size)) v = i;
    const nb = [...near[v]];
    place[v] = k; order.push(v); rows.push(nb);
    for (const i of nb) { near[i].delete(v); for (const j of nb) if (i !== j) near[i].add(j); }   // (the fill-in: its neighbours become each other's)
  }
  // W holds each step's entries together: the pivot, its row to the right, its column below.
  const slot = new Int32Array(n * n).fill(-1), at = [], count = new Int32Array(n), next = [], target = [];
  const put = (i, j) => { slot[i * n + j] = at.length; at.push(i * n + j); };
  for (let k = 0; k < n; k++) {
    const v = order[k], nb = rows[k].sort((a, b) => place[a] - place[b]);
    count[k] = nb.length;
    put(v, v);
    for (const j of nb) { put(v, j); next.push(place[j]); }
    for (const i of nb) put(i, v);
  }
  for (const nb of rows) for (const i of nb) for (const j of nb) target.push(slot[i * n + j]);
  return {
    n, slot, count, order: Int32Array.from(order), at: Int32Array.from(at), next: Int32Array.from(next), target: Int32Array.from(target),
    W: new Float64Array(at.length), y: new Float64Array(n), fallbacks: 0,
  };
}

/** Solve A x = b along `plan`; b becomes x, and A is left as it was. Conductances with a store at every node make each column's diagonal outweigh the rest of the
 *  column, and elimination keeps it so in any order: every multiplier is at most 1 and no pivoting is needed. A system that is not like that (a pivot zero, not finite
 *  or small beside its column, a solution not finite) goes untouched to solveInPlace, with its answer or its 'Singular matrix'. */
export function solveOnPlan(plan, A, b) {
  if (!eliminate(plan, A, b)) { plan.fallbacks++; return solveInPlace(A, b, plan.n); }
  const { n, order, y } = plan;
  for (let k = 0; k < n; k++) b[order[k]] = y[k];
  return b;
}

/** The solution in plan.y, by pivot order; false when the system is not safe without pivoting. Reads A and b, writes neither. */
function eliminate(plan, A, b) {
  const { n, order, at, count, next, target, W, y } = plan;
  for (let s = 0; s < W.length; s++) W[s] = A[at[s]];
  for (let k = 0; k < n; k++) y[k] = b[order[k]];
  let d = 0, r = 0, t = 0;   // this step's pivot in W, its first neighbour in next, its first update in target
  for (let k = 0; k < n; k++) {
    const m = count[k], pivot = W[d], size = Math.abs(pivot), yk = y[k];
    if (!(size > 1e-300 && size < Infinity)) return false;
    for (let i = 0; i < m; i++, t += m) {
      const f = W[d + 1 + m + i] / pivot;
      if (f === 0) continue;
      if (!(f <= MAX_MULTIPLIER && f >= -MAX_MULTIPLIER)) return false;
      for (let j = 0; j < m; j++) W[target[t + j]] -= f * W[d + 1 + j];
      y[next[r + i]] -= f * yk;
    }
    d += 1 + 2 * m; r += m;
  }
  for (let k = n - 1; k >= 0; k--) {
    const m = count[k];
    d -= 1 + 2 * m; r -= m;
    let s = y[k];
    for (let j = 0; j < m; j++) s -= W[d + 1 + j] * y[next[r + j]];
    y[k] = s /= W[d];
    if (!(s - s === 0)) return false;   // (NaN or infinite)
  }
  return true;
}
