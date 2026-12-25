// @ts-check

// Small helpers the guideline path card's algorithm modules share (src/ui/path-algos/<id>.js). Plain data, no page.

/** @import { TreeNode, ScoreRow, ScorePatient, ScoreKitOptions, Tool } from '../types.d.ts' */

/** A leaf action box: the thing to do. */
export const act = (/** @type {string} */ id, /** @type {string} */ t, /** @type {Partial<TreeNode>} */ o = {}) => ({ id, t, act: true, sh: t, ...o });

/** A node's tone passed down to children that have none of their own (an action takes its branch's). Returns the tree. */
export function inheritTone(/** @type {TreeNode} */ tree, tone = 'n') {
  (function w(/** @type {TreeNode} */ n, /** @type {string} */ t) { n.tone = n.tone || t; (n.kids || []).forEach((k) => w(k, /** @type {string} */ (n.tone))); })(tree, tone);
  return tree;
}

/** Child–Pugh class of a score. */
/** The readings the card's header row already shows as tiles (none by default): a chip that would say one again is left out of chips(p, tiled). */
export const NONE = /** @type {Set<string>} */ (new Set());
export const cpClass = (/** @type {number} */ cp) => (cp <= 6 ? 'A' : cp <= 9 ? 'B' : 'C');

/** Leaves under a node (a node with none counts one). */
/** @type {(n: TreeNode) => number} */
export const leavesOf = (n) => (n.kids ? n.kids.reduce((s, k) => s + leavesOf(k), 0) : 1);

// ── The card kinds that are not trees (score, grid, ladder: drawn by path-cards.js) ──
// Their lit set names the answers (and a 'root', so a patient always lights something): the ids are the ones path-cards.js draws from.

/** The index of an option, an integer in 0..n-1 (the patient's answers are stored as the index of the option chosen), else the default. */
export const pickIndex = (/** @type {unknown} */ v, /** @type {number} */ n, /** @type {number} */ d) => {
  const i = Math.trunc(+/** @type {string | number} */ (v)); return v != null && v !== '' && Number.isFinite(i) && i >= 0 && i < n ? i : d;
};

/** A score's total: the points of the option chosen in each row. */
export const scoreTotal = (/** @type {ScoreRow[]} */ rows, /** @type {ScorePatient} */ p) => rows.reduce((s, r) => s + r.o[p[r.k]][1], 0);

/** The score card's patient/lit/reading functions, from its rows and verdict (psvdscore.js, recomp.js). rows: [{ k, n, d?, o: [[label, points]] }]. */
export function scoreKit(/** @type {ScoreKitOptions} */ { rows, verdict, zones, allOf = false, defaults, stmt }) {
  const stateOf = (/** @type {ScorePatient} */ p) => { const t = scoreTotal(rows, p), v = verdict(t, p, rows); return { t, v }; };
  return {
    rows, zones, verdict, allOf, defaults, stmt,
    outcomes: zones.map((_, i) => `z${i}`),
    lit(/** @type {ScorePatient} */ p) { const { v } = stateOf(p); return new Set(['root', ...rows.map((r) => `${r.k}:${p[r.k]}`), `z${v.z}`]); },
    outcomeOf: (/** @type {Set<string>} */ L) => [...L].find((id) => /^z\d+$/.test(id)) || null,
    reading(/** @type {string} */ key, /** @type {ScorePatient} */ p) {
      const { t, v } = stateOf(p), n = rows.length;
      const answers = rows.map((r) => `${r.n}: ${r.o[p[r.k]][0]}`).join('; ');
      return { head: v.head, tone: v.tone, stmt, z: v.z, score: t, why: `${allOf ? `${t} of ${n} met` : `Score ${t}`}. ${answers}.`, next: v.next || '' };
    },
    chips: () => [],
    patientFor(/** @type {Tool<ScorePatient>} */ tool) {
      const base = tool?.patient || /** @type {Partial<ScorePatient>} */ ({}); return Object.fromEntries(rows.map((r) => [r.k, pickIndex(base[r.k], r.o.length, defaults[r.k])])); },
  };
}
