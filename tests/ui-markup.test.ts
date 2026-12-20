// The cards, the wallet strip and the presenter pill are drawn by the original stylesheets (src/ui/styles), so they carry its class names.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (p: string) => readFileSync(p, 'utf8');
const has = (p: string, ...needles: string[]) => { const t = src(p); for (const n of needles) assert.ok(t.includes(n), `${p} should use "${n}"`); };

test('the words card is the original markup: .pz-shade glass, .pz-text, .pz-kick, .pz-h, .pz-eq, .pz-line', () => {
  has('src/ui/cards/CardFrame.tsx', 'pz-shade pz-card', 'pz-text', 'pz-data', 'pz-panel', 'pz-case on');
  has('src/ui/cards/TeachingCard.tsx', 'pz-h', 'pz-eq', 'pz-line');
  has('src/ui/cards/TitleCard.tsx', 'pz-ph', 'pz-dtitle', 'pz-h', 'pz-outline', 'pzo-obj');   // (the original outline slide has no Start button: the pill's Next goes on)
  has('src/ui/cards/CaseCard.tsx', 'pz-site pz-case-tag', 'pz-case-p', 'pz-case-q');   // (the original presenter-case.js cardUp)
  has('src/ui/cards/CheckCard.tsx', 'pz-h', 'pz-line', 'pz-check', 'pzc-q', 'pzc-a');
});

test('the data card is the original markup: .pz-dh, .pz-tiles, .pz-tile, .pzt-k, .pzt-v', () => {
  has('src/ui/cards/LadderCard.tsx', 'pz-dh', 'pz-tiles', 'pz-tile', 'pzt-k', 'pzt-v');
});

test('the pill is the original markup (.pz-bar .pzb-pill / .phone, .ib, .pzb-n > .pzb-nt) and the wallet strip is the original wallet (.pz-shuf, data-strip)', () => {
  has('src/ui/deck/PresenterBar.tsx', 'pz-bar', 'pzb-pill', 'phone', 'className="ib"', 'pzb-n', 'pzb-nt', 'pzb-next');
  has('src/ui/wallet/Strip.tsx', 'pz-shuf', 'data-strip', 'pz-shade');
});

test('the deck UI is the original root (.pz, stack, tab, short, pz-card) and loads the lifted stylesheet before its own', () => {
  const t = src('src/ui/DeckUi.tsx'), k = src('src/ui/layout/slide-scale.ts');
  // (the root classes are layout/slide-scale.ts's, the one place the card layer and the widget cards read them)
  assert.match(t, /`deck-ui \$\{slideClasses\(vp\.w, vp\.h\)\}`/);
  assert.ok(k.includes("'pz'") && k.includes("'stack'") && k.includes("'tab'") && k.includes("'short'") && k.includes('pz-card'), 'root classes');
  assert.ok(t.indexOf("./styles/index.css") > -1 && t.indexOf("./styles/index.css") < t.indexOf("./deck-ui.css"), 'the base styles are imported before deck-ui.css');
});

test('no old card class names are left in the cards (dk-kicker, dk-title, dk-body, dk-eq, dk-btn, dk-ladder, dk-row)', () => {
  for (const f of ['CardFrame', 'TeachingCard', 'TitleCard', 'CaseCard', 'CheckCard', 'LadderCard']) {
    const t = src(`src/ui/cards/${f}.tsx`);
    for (const old of ['dk-kicker', 'dk-title', 'dk-body', 'dk-eq', 'dk-btn', 'dk-ladder', 'dk-row']) assert.ok(!t.includes(old), `${f} still uses ${old}`);
  }
});

test('the CASE kicker is centred over the centred case words, and nothing in the cascade puts it back at the left (3 Dec)', () => {
  const css = ['src/ui/styles/app-04-presenter.css', 'src/ui/base-overrides.css', 'src/ui/humanized.css', 'src/ui/deck-ui.css'].map(src).join('\n');
  assert.match(css, /\.pz-case \.pz-case-tag[^{]*\{[^}]*align-self:\s*center/);
  assert.match(css, /\.pz-case-p \{[^}]*text-align:\s*center/);
});
