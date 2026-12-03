// The 12 px floor, in the style sheets (docs/approved/type.md). Found 29 Nov: the insufflation ladder's names (Intravariceal, Intraluminal, Transmural) were `font: 500 11px` literal in
// .endo-fill-read dt, outside every token and every max(12px, …) guard, so no size test saw them. This reads every shipped style sheet and fails on any literal font size under 12 px
// that is not wrapped in max()/clamp()/min(). Node only; sizes an `em` or a token gives need the debug audit's small-text scan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseCss } from './css-parse.ts';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === 'debug' ? [] : walk(p)) : p.endsWith('.css') ? [p] : []; });

const WAIT: string[] = [];

test('no card style sheet sets a literal font size under 12 px outside max()/clamp()/min()', () => {
  const bad: string[] = [];
  let n = 0;
  for (const f of [...walk('src/ui'), ...walk('src/scene')]) {
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1]!.trim().replace(/\s+/g, ' ');
      for (const d of m[2]!.split(';')) {
        const mm = /^\s*(font-size|font)\s*:(.*)$/.exec(d); if (!mm) continue;
        n++;
        let v = mm[2]!; for (let i = 0; i < 4; i++) v = v.replace(/(max|min|clamp|calc)\([^()]*\)/g, '');
        const hit = /(?:^|[\s:])(\d+(?:\.\d+)?)px(?![\w-])/.exec(mm[1] === 'font' ? v.replace(/\/[\d.]+/, '') : v);
        if (hit && parseFloat(hit[1]!) < 12 && !WAIT.includes(`${f}:${sel}`)) bad.push(`${f}: ${sel} → ${hit[1]}px`);
      }
    }
  }
  assert.ok(n > 400, `${n} declarations judged`);
  assert.deepEqual(bad, []);
});

test('the insufflation ladder lettering is 12 px and the foot row stays a fixed 36 px, so the card does not change size', () => {
  // (the instrument's own sheet since 3 Dec: the names are its label step, 12 px on a slide's card)
  const rules = parseCss('endo.css', readFileSync('src/ui/tests/endo/endo.css', 'utf8'));
  const decl = (sel: string, prop: string) => rules.find((r) => r.sel === sel && !r.ctx)?.decls.find((d) => d.prop === prop)?.value;
  assert.equal(decl('.endo[data-fill] > *', '--endo-label'), '12px');
  assert.ok(decl('.endo-pr > dt', 'font')?.startsWith('500 var(--endo-label)/1.1'));
  assert.equal(decl('.endo-ffoot', 'height'), '36px');
});

import { fontPx } from '../src/scene/labels/type.ts';
test('the Circuit resistor captions (reading 11.5, key 9.5 design sizes) draw at 12 px or more on every screen, and the key keeps no 9.5 px fallback', () => {
  for (const [w, h] of [[320, 568], [375, 667], [390, 844], [844, 390], [820, 1180], [1440, 900]] as const) for (const s of [9.5, 11.5]) assert.ok(fontPx(s, { w, h }) >= 12, `${w}x${h}: design ${s} → ${fontPx(s, { w, h })} px`);
  assert.match(readFileSync('src/scene/circuit/captions.css', 'utf8'), /\.cc-key \{ font-weight: 500; font-size: 12px;/);
});

test('a phone shows the criteria alone: the Child–Pugh and MELD block (288 px) is not stacked under them, which zoomed Preemptive TIPS to about 8 px (29 Nov)', async () => {
  const { scoresUnderCriteria } = await import('../src/ui/charts/scores/slides.ts');
  assert.equal(scoresUnderCriteria('stack', false), false);   // iPhone upright
  assert.equal(scoresUnderCriteria('short', true), false);    // iPhone on its side
  assert.equal(scoresUnderCriteria('tab', false), true);      // iPad upright
  assert.equal(scoresUnderCriteria('wide', false), true);     // Mac
  const src = readFileSync('src/ui/talk/ToolCardBody.tsx', 'utf8');
  assert.match(src, /sc && scoresUnderCriteria\(layoutOf\(vpw, vph\), isSideways\(vpw, vph\)\)/);
});
