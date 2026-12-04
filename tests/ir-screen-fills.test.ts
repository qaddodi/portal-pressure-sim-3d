// The IR pane's monitor fills its screen (Mohammad, 4 Dec 2026: "monitor for HVPG isn't correctly zoomed"). The screen is 9:4 and clips (ir.css .ir-screen); the monitor's box stands in it
// absolutely, inset 0, and the tracing is drawn at the box's measured height (Cv.tsx). The Tests card's rule for every chart box, `.instrument-workspace .instrument-view .chart-box`
// (app-06-plate.css: height var(--plot-h), up to 380 px; min-height 190 px), outranked the screen's rule, so the box stood 380 px tall in a 241 px screen and the foot of the tracing (its 0 and 5
// lines) was cut off, on every size. The rule held here: the screen's box rule outranks every rule anywhere in the app's sheets that sizes or places a chart box in the Tests card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
function sheets(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) sheets(p, out); else if (f.endsWith('.css')) out.push(p); }
  return out;
}
/** Specificity [ids, classes/attributes/pseudo-classes, types] of one selector (enough for these sheets: :where is zero, :is and :not count their widest argument). */
export function specificity(sel: string): [number, number, number] {
  let s = sel.replace(/::?[\w-]+\(\s*\)/g, '');
  s = s.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '');
  // :is(...) / :not(...): the widest argument
  s = s.replace(/:(?:is|not|has)\(((?:[^()]|\([^()]*\))*)\)/g, (_m, a: string) => {
    const best = a.split(',').map((x) => specificity(x.trim())).sort((p, q) => q[0] - p[0] || q[1] - p[1] || q[2] - p[2])[0] ?? [0, 0, 0];
    return ' ' + '#x'.repeat(best[0]) + '.x'.repeat(best[1]);
  });
  const ids = (s.match(/#[\w-]+/g) ?? []).length;
  const cls = (s.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) ?? []).length;
  const types = (s.replace(/\[[^\]]+\]/g, '').match(/(^|[\s>+~])[a-z][\w-]*/gi) ?? []).length;
  return [ids, cls, types];
}
/** A selector list split at its top-level commas (not those inside :where(...) and its kin). */
function topSplit(list: string): string[] {
  const out: string[] = []; let d = 0, cur = '';
  for (const ch of list) { if (ch === '(') d++; else if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const gt = (a: number[], b: number[]) => a[0]! !== b[0]! ? a[0]! > b[0]! : a[1]! !== b[1]! ? a[1]! > b[1]! : a[2]! > b[2]!;
/** A rule that can reach the IR pane's monitor box in the Tests card: its last compound names .chart-box or .hvpg-box, and nothing in it names another place (a slide's card, another pane, a square box). */
const OTHER = /\.pz\b|\.pz-|fibroscan|\.square|data-pane="(?!hvpg)|\.dop-|\.pt-box|\.endo|\.ab-|\.ir-screen/;

test("the IR screen's monitor box outranks every rule that sizes or places a chart box in the Tests card", () => {
  const ir = readFileSync(join(ROOT, 'src/ui/tests/ir/ir.css'), 'utf8');
  const mine = /(\.ir-screen > [^{]+)\{([^}]*)\}/.exec(ir);
  assert.ok(mine, 'the screen rule');
  const decl = new Map(mine[2]!.split(';').map((d) => d.split(':').map((x) => x.trim()) as [string, string]).filter(([k]) => k));
  for (const [k, v] of [['position', 'absolute'], ['inset', '0'], ['height', 'auto'], ['min-height', '0']] as const) assert.equal(decl.get(k), v, `the screen's box: ${k}`);
  const ours = specificity(mine[1]!.trim());
  let seen = 0;
  for (const f of sheets(join(ROOT, 'src/ui'))) {
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
      if (!/(^|;|\s)(height|min-height|position|inset|top|bottom)\s*:/.test(m[2]!)) continue;
      for (const sel of topSplit(m[1]!)) {
        const last = sel.split(/\s*[>+~\s]\s*/).pop() ?? '';
        if (!/\.chart-box|\.hvpg-box/.test(last) || OTHER.test(sel)) continue;
        seen++;
        assert.ok(gt(ours, specificity(sel)), `${f.replace(ROOT, '')}: "${sel}" (${specificity(sel)}) is not outranked by the screen's box rule (${ours})`);
      }
    }
  }
  assert.ok(seen >= 4, `${seen} chart-box rules judged`);
});

test('specificity: the cases these sheets use', () => {
  assert.deepEqual(specificity('.instrument-workspace .instrument-view .chart-box'), [0, 3, 0]);
  assert.deepEqual(specificity(':where(:root[data-layout="phone"]) .instrument-workspace .instrument-view .chart-box'), [0, 3, 0]);
  assert.deepEqual(specificity('.ir-screen > .chart-box.hvpg-box[data-fit]'), [0, 4, 0]);
  assert.deepEqual(specificity('.hvpg-box[data-fit] > :is(.cv, canvas)'), [0, 3, 0]);
});
