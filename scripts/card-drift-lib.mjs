// The page's recorded text nodes as src/shared/text/measure.ts runs (scripts/card-drift-probe.mjs writes them; scripts/card-drift.mjs and tests read them).
const FAMILY = { Inter: 'Inter', Fraunces: 'Fraunces' };
/** The page's text nodes as measure.ts runs: one run per text node, a box (a pill, a chip) or a nowrap group whole. */
export function runsFromPage(runs) {
  const faceOf = (p) => ({ family: FAMILY[p.ff] ?? 'Inter', weight: p.fw, size: p.fs, ls: p.ls, tnum: p.tnum });
  // (an unbreakable group is the outermost: a nowrap span, else an inline box; inside it, each box keeps its own padding and reserve)
  const groupOf = (p) => (p.nw ? `nw${p.nw}` : p.box ? `b${p.box}` : null);
  const boxes = (ps) => {
    const out = [];
    for (let k = 0; k < ps.length;) {
      const p = ps[k];
      if (p.box == null) { out.push({ text: p.t, face: faceOf(p) }); k++; continue; }
      let m = k;
      const inner = [];
      while (m < ps.length && ps[m].box === p.box) inner.push(ps[m++]);
      out.push({ text: inner.map((x) => x.t).join(''), face: faceOf(p), parts: inner.map((x) => ({ text: x.t, face: faceOf(x) })), padL: p.boxPad, marginR: p.boxMr, minW: p.boxMin || 0, ...(p.sizer ? { reserve: p.sizer } : {}) });
      k = m;
    }
    return out;
  };
  const out = [];
  for (let i = 0; i < runs.length;) {
    const g = groupOf(runs[i]);
    if (g === null) { out.push({ text: runs[i].t, face: faceOf(runs[i]) }); i++; continue; }
    let j = i;
    while (j < runs.length && groupOf(runs[j]) === g) j++;
    const ps = runs.slice(i, j);
    out.push({ text: ps.map((x) => x.t).join(''), face: faceOf(ps[0]), nowrap: true, parts: boxes(ps) });
    i = j;
  }
  return out;
}

