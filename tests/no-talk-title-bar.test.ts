// 21 Nov (owner: "wtf is this rounded rectangle at the bottom"): the presenter's bar carries the pill only. The talk's title never stands beside it, on any screen.
import { mergedCss } from './merged-css.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { barOf } from '../src/ui/layout/plan.ts';
const safe = { top: 0, right: 0, bottom: 0, left: 0 };
const VPS = [[1440, 900], [1920, 1080], [820, 1180], [390, 844], [844, 390]].map(([w, h]) => ({ w, h, safe }) as never);

test('no talk title bar: not in the markup, the styles, the fade-out or the bar placement', () => {
  for (const p of ['src/ui/deck/PresenterBar.tsx', 'src/ui/deck-ui.css', 'src/ui/shell/talk.ts', 'src/ui/layout/plan.ts']) assert.ok(!/dk-bar-title/.test(readFileSync(p, 'utf8')), p);
  for (const s of VPS) assert.ok(!('title' in barOf(s)));
});

test('no beat strokes under the slide count', () => {
  for (const p of ['src/ui/deck/PresenterBar.tsx', 'src/ui/deck-ui.css']) assert.ok(!/pzb-pips/.test(readFileSync(p, 'utf8')), p);
  // (the base styles began as the original's and kept a .pzb-pips rule; 3D held it inert. The dead-code sweep of 3 Dec 2026 took both out, so no stylesheet may bring the strokes back)
  for (const p of ['src/ui/base-overrides.css', ...readdirSync('src/ui/styles').filter((f) => f.endsWith('.css')).map((f) => `src/ui/styles/${f}`)]) {
    assert.ok(!/\.pzb-pips\b[^{]*\{/.test(readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')), p);
  }
});
