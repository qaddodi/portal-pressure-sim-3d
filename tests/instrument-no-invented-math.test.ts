// Instrument surfaces (the Tests card, the chart cards) draw numbers the engine worked out; they never make a clinical number of their own.
// Review 16 Dec (INST-01): a "Preview (est. PSG N mmHg)" slider scaled the stent's pressure drop by (d0/d)^1.6, an exponent with no source, in src/ui/tests/ir/CurvesView.tsx.
// The clinical guard read only the talks, so it passed. This reads the instrument component files (.tsx, hand-written) and refuses
//   1. a power on a value (Math.pow, the ** operator): a UI file that raises a metric to a power is making up a law; ask the engine (whatIfOf) instead;
//   2. a label that presents an estimate of a pressure gradient ("est. PSG", "estimated PPG", "est. HVPG").
// (Math.pow(10, -d) is decimal rounding and is allowed.) Drawing code in .ts/.js (curves, waveforms, easing) is not a surface that prints a clinical number and is not read here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SURFACES = ['src/ui/tests', 'src/ui/charts'];
const files = (dir: string, out: string[] = []): string[] => {
  for (const n of readdirSync(join(ROOT, dir))) {
    const p = `${dir}/${n}`;
    if (statSync(join(ROOT, p)).isDirectory()) files(p, out);
    else if (/\.tsx$/.test(n) && !/\.(generated|copied|baked)\./.test(n)) out.push(p);
  }
  return out;
};
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

export const POWER = /Math\.pow\s*\((?!\s*10\s*,)|\*\*(?!\/)/;
export const GRADIENT_ESTIMATE = /\b(?:est(?:imated?|\.)?)\s+(?:PSG|PPG|HVPG|gradient)\b/i;

test('the instrument files are read (the guard cannot pass by reading nothing)', () => {
  const all = SURFACES.flatMap((d) => files(d));
  assert.ok(all.length > 20, `only ${all.length} instrument .tsx files found`);
  assert.ok(all.includes('src/ui/tests/ir/CurvesView.tsx'));
});

test('the patterns see the formula that was removed', () => {
  assert.ok(POWER.test('Number(st.dp) * Math.pow(curDia / shownDia, 1.6)'));
  assert.ok(POWER.test('st.dp * (curDia / shownDia) ** 1.6'));
  assert.ok(GRADIENT_ESTIMATE.test('`Preview (est. PSG ${estPpg.toFixed(1)} mmHg)`'));
});

test('no instrument surface raises a value to a power or labels an estimated gradient', () => {
  const bad: string[] = [];
  for (const f of SURFACES.flatMap((d) => files(d))) {
    const t = code(readFileSync(join(ROOT, f), 'utf8'));
    if (POWER.test(t)) bad.push(`${f}: a power on a value`);
    if (GRADIENT_ESTIMATE.test(t)) bad.push(`${f}: an estimated pressure gradient label`);
  }
  assert.deepEqual(bad, [], 'a clinical number on an instrument comes from the engine (whatIfOf), never from arithmetic in the view');
});
