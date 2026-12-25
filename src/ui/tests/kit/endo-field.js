// @ts-check
export const NCOL = 4;

export const sstep = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Columns for a given engorgement (grow 0..1) and band count. The four column records are kept and written again each time (renderEndo
// reads them within its call and keeps none).
export const COLS = /** @type {(Record<'a0' | 'ph' | 'ph2' | 'ph3' | 'A1' | 'A2' | 'f1' | 'f2' | 'w0' | 'amp' | 'ampK' | 'vk', number> & { zb: number[] })[]} */ ([]);
for (let c = 0; c < NCOL; c++) COLS.push({ a0: 0, ph: 0, ph2: 0, ph3: 0, A1: 0, A2: 0, f1: 0, f2: 0, w0: 0, amp: 0, zb: [], ampK: 0, vk: 0 });

