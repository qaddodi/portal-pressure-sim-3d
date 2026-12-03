// W4 of the UI production audit (2 Dec): a control's visible short side is --hit, and corners and shadows are tokens. The ratchets (tests/tap-size.test.ts, the lint rules raw-radius and raw-shadow) stop
// the count from rising; this pins the general rule behind them: --hit is the one number (36 with a mouse, 44 on touch), the raised part's shadow is typed once, and the controls the audit named first
// clear their floor on every screen. Reads the stylesheets with no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCss, stylesheets } from './css-parse.ts';
import { measure, offenders } from './tap-size-helpers.ts';

const rules = stylesheets().flatMap(([path, css]) => parseCss(path, css));
const rootDecl = (prop: string, ctx: string): string | undefined => rules.find((r) => r.file === 'ui/styles/tokens.css' && r.sel === ':root' && r.ctx === ctx && r.decls.some((d) => d.prop === prop))?.decls.find((d) => d.prop === prop)?.value;

test('--hit is one number: 36 px with a mouse, 44 px on touch, set in tokens.css and nowhere per surface', () => {
  assert.equal(rootDecl('--hit', ''), '36px');
  assert.equal(rootDecl('--hit', '@media (pointer: coarse)'), '44px');
  const set = rules.filter((r) => r.decls.some((d) => d.prop === '--hit') && !(r.file === 'ui/styles/tokens.css' && r.sel === ':root')).map((r) => `${r.file}: ${r.sel}`);
  assert.deepEqual(set, [], '--hit is read by a control, never set again for one card or one bar');
});

test('the raised part of a control takes --shadow-raised: its shadow is typed once, in tokens.css', () => {
  const token = rootDecl('--shadow-raised', '');
  assert.ok(token && token.includes('--night-rgb') && token.includes('--hairline'), 'the token is a soft drop and a hairline ring');
  const typed = rules.filter((r) => r.file !== 'ui/styles/tokens.css').flatMap((r) => r.decls.filter((d) => d.prop === 'box-shadow' && d.value.includes('--night-rgb) / .12')).map(() => `${r.file}: ${r.sel}`));
  assert.deepEqual(typed, [], 'a raised part says var(--shadow-raised), not its own copy of the pair');
  const using = new Set(rules.filter((r) => r.decls.some((d) => d.prop === 'box-shadow' && d.value === 'var(--shadow-raised)')).map((r) => r.file));
  for (const f of ['ui/surface/button.css', 'ui/cards/back/flip.css', 'ui/styles/app-07-floating.css', 'ui/styles/app-08-cards.css']) assert.ok(using.has(f), `${f} takes the token`);   // (tests-card.css's raised display left with the Doppler's own sheet: it is the Seg now, button.css)
});

test('the controls the audit named first clear their floor on every screen: the presenter pill, the case bar, the Mac top bar\'s tools', () => {
  const under = offenders(measure().controls);
  for (const key of ['.pz-bar .ib', '.pz-bar .pzb-n', '.pz-bar button.pzb-n', '.cb-ib', '.cb-ib.cb-play', '.cb-leave', '.case-bar[data-rows] .cb-leave']) assert.equal(under[key], undefined, `${key} is ${JSON.stringify(under[key])} short`);
  for (const key of ['.pal-btn', '.top-right .ib', '.top-right .pal-btn']) assert.equal(under[key]?.mouse, undefined, `${key} stands under 36 px with a mouse`);
});
