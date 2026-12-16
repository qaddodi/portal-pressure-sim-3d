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
      // (a roll's layers stand in one cell: the shown value and the stop after it are the text; the sizer's texts are what the box keeps room for)
      const shown = inner.filter((x) => x.layer === null || x.layer === 'cur');
      const layers = new Map();
      for (const x of inner) if (x.layer && x.layer !== 'cur' && x.layer !== 'out') layers.set(x.layer, (layers.get(x.layer) ?? '') + x.t);
      out.push({ text: shown.map((x) => x.t).join(''), face: faceOf(p), parts: shown.map((x) => ({ text: x.t, face: faceOf(x) })), padL: p.boxPad, marginR: p.boxMr, minW: p.boxMin || 0, ...(layers.size ? { reserve: [...layers.values()] } : {}) });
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
    out.push({ text: ps.map((x) => x.t).join(''), face: faceOf(ps[0]), nowrap: true, parts: boxes(ps), atomic: ps[0].box != null });
    i = j;
  }
  return out;
}

