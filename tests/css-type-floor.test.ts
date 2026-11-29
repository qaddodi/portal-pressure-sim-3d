// The 12 px floor, in the style sheets (docs/approved/type.md). Found 29 Nov: the insufflation ladder's names (Intravariceal, Intraluminal, Transmural) were `font: 500 11px` literal in
// .endo-fill-read dt, outside every token and every max(12px, …) guard, so no size test saw them. This reads every shipped style sheet and fails on any literal font size under 12 px
// that is not wrapped in max()/clamp()/min(). Node only; sizes an `em` or a token gives need the debug audit's small-text scan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === 'debug' ? [] : walk(p)) : p.endsWith('.css') ? [p] : []; });

// Figure labels in the 3D scene (not cards) that predate the floor and wait on Mohammad's ruling; each is named so a new one cannot hide behind it.
const WAIT = ['src/scene/circuit/captions.css:.lb.cc-res .cc-key'];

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
  const css = readFileSync('src/ui/styles/app-05-presenter-cards.css', 'utf8');
  assert.match(css, /\.endo-fill-read dt \{ font: 500 12px\/1\.1/);
  assert.match(css, /\.endo-ffoot \{[^}]*height: 36px/);
});
