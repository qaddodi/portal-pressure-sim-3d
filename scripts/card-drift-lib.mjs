// The page's recorded text nodes as scripts/text/measure.ts runs (scripts/card-drift-probe.mjs writes them; scripts/card-drift.mjs and tests read them).
import { DISPLAY_FAMILY } from '../src/ui/type-faces.ts';
// (the page's family, as the measure's role: the display face's name is read from its one token, never typed)
/** @type {(ff: string) => 'ui' | 'display'} */
const roleOf = (ff) => (ff === DISPLAY_FAMILY ? 'display' : 'ui');
/** The page's text nodes as measure.ts runs: one run per text node, a box (a pill, a chip) or a nowrap group whole. */
export function runsFromPage(runs) {
  const faceOf = (p) => ({ family: roleOf(p.ff), weight: p.fw, size: p.fs, ls: p.ls, tnum: p.tnum });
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


/** The width a recorded paragraph was set in: its clientWidth, a whole number, or its own fractional width where that is the same box. A one-line heading that shrinks to its
 *  words (the title card's "Outline and objectives", 196.44 px wide with a clientWidth of 196) was never set in a width at all: its box is its words, so it is judged unbounded. */
export const widthOf = (t) => {
  const end = Math.max(0, ...(t.xs ?? []).map((x) => x[1]));
  if (t.nLines === 1 && t.w > 0 && Math.abs(t.w - end) < 0.5) return Infinity;
  return t.w > t.cw && t.w - t.cw < 1 ? t.w : t.cw;
};

/** The lines a recorded paragraph stands in. Records made before the probe counted a broken word's second line are one short where the last word broke at its hyphen
 *  (HVPG wedge on an iPhone: "time-" ends a line, "compressed." stands alone on the last): a word that ends left of where it starts stood on two lines. */
export const linesOf = (t) => {
  const last = t.xs?.[t.xs.length - 1];
  return t.nLines + (last && last[1] < last[0] && t.breaks?.[t.breaks.length - 1] === t.nLines - 1 ? 1 : 0);
};
