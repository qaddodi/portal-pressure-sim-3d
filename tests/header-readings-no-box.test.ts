// An instrument card's header readings ("16.7" mmHg, "0.0" L) have no dark box behind them (owner, 28 Nov, Fluid balance card, iPhone).
// Root cause: the lifted rule `.pz-hi > b { -webkit-text-stroke: 3px var(--label-halo) }` (dark ink in a dark theme) painted inside a Roll's overflow-hidden box. The reading is on the card's own ground and needs no halo.
// Every header reading (every instrument card, deck and device size) is the one markup TilesHead writes: `.pz-hi > b`, so one rule covers them; this pins the rule and that nothing gives the reading a background or shadow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const ui = new URL('../src/ui/', import.meta.url);
const files = ['humanized.css', 'deck-ui.css', 'shell/global.css', 'base-overrides.css', ...readdirSync(new URL('styles/', ui)).filter((f) => f.endsWith('.css')).map((f) => `styles/${f}`)];
const rules = files.flatMap((f) => [...readFileSync(new URL(f, ui), 'utf8').matchAll(/([^{}\n][^{}]*)\{([^{}]*)\}/g)].map((m) => ({ f, sel: m[1]!.trim(), body: m[2]! })));
const onReading = (sel: string) => sel.split(',').some((s) => /\.pz-hi\b(?!\w)[^,]*>\s*b\b/.test(s) && !/\.app\.pz-hi|\.app:not/.test(s.trim().split('>')[0]!) || /\.pz-hr\b.*\b(b|\.dk-roll)\b/.test(s));

test('a header reading is stroked by nothing: the humanized rule clears the outline (its layer, not !important, makes it win)', () => {
  const r = rules.find((x) => x.f === 'humanized.css' && /\.pz-hi > b,/.test(x.sel));
  assert.ok(r, 'no clearing rule');
  assert.match(r.body, /-webkit-text-stroke:\s*0\s*;/); assert.doesNotMatch(r.body, /!important/);
});

test('no rule gives a header reading a background, a box shadow or an outline', () => {
  const bad = rules.filter((r) => onReading(r.sel) && /(^|;|\s)(background(-color)?|box-shadow|outline|text-shadow)\s*:\s*(?!none|transparent|0)/.test(r.body));
  assert.deepEqual(bad.map((r) => `${r.f}: ${r.sel}`), []);
});

test('a rolled number on a data card has no text shadow: the card\'s halo, cut flat by the Roll box, was the dark rectangle (3 Dec)', () => {
  const r = rules.find((q) => q.f === 'humanized.css' && /\.pz-data \.dk-roll,/.test(q.sel));
  assert.ok(r, 'no clearing rule');
  assert.match(r.body, /text-shadow:\s*none\s*;/); assert.doesNotMatch(r.body, /!important/);
  // the halo that rule answered was the card's own 10 px cloud, now gone (owner ruling Q13, 3 Dec, docs/approved/unasked-glows.md); the clearing rule stays as the guard. The Roll box is the one that clipped it
  assert.ok(!rules.some((q) => /\.pz-(data|text)\b/.test(q.sel) && /text-shadow:\s*0 0 10px/.test(q.body)), 'the card\'s soft cloud is back');
  assert.ok(rules.some((q) => q.f === 'shell/global.css' && /\.dk-roll\s*$/.test(q.sel) && /overflow:\s*visible clip/.test(q.body)));
  // nothing in any sheet puts a shadow or a stroke back on the reading, in a layer that would win over the clearing one
  const back = rules.filter((q) => /\.pz-(hr|hi)\b|\.dk-roll\b/.test(q.sel) && /(text-shadow|-webkit-text-stroke)\s*:\s*(?!none|0\s*;|0\s*$)/.test(q.body) && !/^\.app /.test(q.sel.trim()) && q.f !== 'humanized.css');
  assert.deepEqual(back.map((q) => `${q.f}: ${q.sel.split('\n').pop()}`), ['styles/app-11-deck-visuals.css: .pz-hi > b']);
});

test('the clearing rules do not need `.app` above the card: a talk\'s cards (.deck-ui) are not inside it, so an `.app`-prefixed rule never reached them (3 Dec, slide-card header 9.5 and 34 kept the box)', () => {
  const sels = rules.filter((q) => q.f === 'humanized.css' && /(-webkit-text-stroke:\s*0|text-shadow:\s*none)/.test(q.body) && /\.pz-hi > b|\.dk-roll/.test(q.sel)).map((q) => q.sel.split('\n').pop()!.trim());
  assert.equal(sels.length, 2);
  for (const s of sels) assert.doesNotMatch(s, /\.app\b/, s);
});
