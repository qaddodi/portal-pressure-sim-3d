// The ledger as the page reads it: the study rows, and every change that moves the wrong way. Pure, so node tests read it.
import ledger from './ledger.json' with { type: 'json' };
import type { Row, Way } from './words.ts';

export const ROWS = ledger.rows as unknown[] as Row[];
const CHECKS: Way[] = (ledger.checks as unknown[] as (Omit<Way, 'studies'> & { study: Way['studies'][number] })[]).map((c) => ({ ...c, studies: [c.study] }));
export const WRONG: Way[] = [...CHECKS.filter((c) => c.status === 'wrong-dir'), ...(ledger.matrix.misses as unknown[] as Way[])];
export const WAYS = {
  total: ledger.matrix.total + CHECKS.length,
  ok: ledger.matrix.ok + CHECKS.filter((c) => c.status === 'ok').length,
  wrong: WRONG.length,
  unjudged: ledger.matrix.unjudged,
};
export const AREAS = [...new Set(ROWS.map((r) => r.area))];
