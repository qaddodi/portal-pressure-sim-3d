// The SBP-prophylaxis card (tipping, antibiotic-card) gained BUN in its last row (4 Dec UI review W-20). A row may not grow the card: each row is set no wider, in Inter at the
// criteria size, than the widest row the card already had before (so a row that fit on one line at a size still fits there, and the card's height cannot change).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measure } from '../src/ui/charts/measure.ts';
import { loadSource } from '../src/decks/source.ts';

const width = (t: string) => t.split(/(\*\*[^*]+\*\*)/).reduce((a, p) => a + (p.startsWith('**') ? measure(p.slice(2, -2), 13, 600) : measure(p, 13, 400)), 0);

test('the SBP card\'s renal row names creatinine, BUN and sodium and is no wider than the row it replaced', async () => {
  const d = await loadSource('tipping');
  const s = (d.slides as { id: string; tool?: { rows?: unknown[] } }[]).find((x) => x.id === 'antibiotic-card')!;
  const rows = s.tool!.rows!.map((r) => (typeof r === 'string' ? r : Array.isArray(r) ? String(r[0]) : (r as { text: string }).text));
  const renal = rows.at(-1)!;
  assert.match(renal, /creatinine/); assert.match(renal, /BUN ≥25/); assert.match(renal, /Na ≤130/);
  // (the 3 Dec row, "or **sodium ≤130 mEq/L** or **creatinine ≥1.2 mg/dL**", set at 299 px)
  assert.ok(width(renal) <= width('or **sodium ≤130 mEq/L** or **creatinine ≥1.2 mg/dL**'), `${Math.round(width(renal))} px`);
});
