import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BAR, BAR_PLACE, barControls, barControl, type BarId } from '../src/ui/shell/features.ts';
import { LAYOUT_CLASSES, type LayoutClass } from '../src/ui/layout/rules2d.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { SURFACES, kindOf } from '../src/ui/surface/kinds.ts';
import { opener, OPENER_POPUP } from '../src/ui/surface/kinds.ts';

// The UI production audit's W7 (2 Dec 2026, "Show everywhere"): one name per function, and every bar generated from one table. The rule these tests pin, for every control and every screen:
//   a control has ONE word, in the table (shell/features.ts BAR); the top bar, the thumb bar and the presenter pill are generated from it, so two bars can never name a function two ways
//   (the phone's tab said Figure, once Layers, while the laptop's button for the same menu said Show); and every opener of a surface says aria-haspopup the one way (surface/kinds.ts).

const src = (p: string): string => readFileSync(p, 'utf8');
const code = (p: string): string => src(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const ids = (l: LayoutClass, place: 'top' | 'thumb' | 'pill'): BarId[] => barControls(place, l).map((c) => c.id);

test('every control has one word, and no two controls share one', () => {
  const words = BAR.map((c) => c.word);
  assert.equal(new Set(words).size, words.length, words.join(', '));
  assert.equal(new Set(BAR.map((c) => c.id)).size, BAR.length);
  assert.ok(BAR.every((c) => c.word.length > 0 && (c.icon === null || c.icon.length > 0)));
  // the top bar's words are the interface words' labels (the parity table and the spoken names read them there): one text, never two
  for (const [id, dom] of [['show', 'btnBlood'], ['lens', 'btnLayers'], ['treat', 'btnTreat'], ['tests', 'tabInstruments'], ['settings', 'btnSettings'], ['search', 'btnPalette']] as const) {
    assert.equal(barControl(id).word, UI.topbar.find((t) => t.id === dom)!.label, id);
  }
});

test('the function that opens Show is named Show on every screen: the old Figure and Layers are gone', () => {
  assert.equal(barControl('show').word, 'Show');
  for (const c of BAR) assert.ok(!/^(Figure|Layers|Blood)$/i.test(c.word), `${c.id} is named ${c.word}`);
  assert.ok(!('thumbTabs' in UI.menus), 'the foot has no list of tab words of its own: the table is where they are');
  assert.deepEqual(barControls('thumb', 'phone').map((c) => c.word), ['Treat', 'Tests', 'Search', 'Show', 'Settings']);
  assert.equal(UI.menus.layersPhone.every((r) => r.menu === 'Show'), true, 'the rows Show holds on a phone say they are Show\'s');
});

test('what stands in each bar on each screen: the foot has the actions on a phone and an upright iPad, the top bar on the rest, the lens stays at the top everywhere', () => {
  const ACTIONS: BarId[] = ['treat', 'tests', 'settings', 'search'];
  for (const l of LAYOUT_CLASSES) {
    const foot = BAR_PLACE[l] === 'thumb';
    assert.deepEqual(ids(l, 'thumb'), foot ? ['treat', 'tests', 'search', 'show', 'settings'] : [], l);
    const top = ids(l, 'top');
    assert.ok(top.includes('lens'), `${l}: the colour key stays in the top bar`);
    for (const id of ['show', ...ACTIONS] as BarId[]) assert.equal(top.includes(id), !foot, `${l}: ${id} stands in the top bar only where the foot does not hold it`);
    // never in two bars at once
    for (const id of ids(l, 'thumb')) assert.ok(!top.includes(id), `${l}: ${id} in both bars`);
    assert.deepEqual(ids(l, 'pill'), ['prev', 'slides', 'next', 'settings', 'end-talk'], `${l}: the pill`);
  }
  // the top bar's own order: Show, then the lens in the figure's pill; Treat, Tests, Search, the gear in the actions'
  assert.deepEqual(ids('wide', 'top'), ['show', 'lens', 'treat', 'tests', 'search', 'settings']);
  assert.deepEqual(barControls('top', 'wide').map((c) => c.at.top!.zone), ['figure', 'figure', 'actions', 'actions', 'actions', 'actions']);
});

test('the bars are generated from the table: no bar writes a control\'s word or icon of its own', () => {
  const top = src('src/ui/shell/TopBar.tsx'), foot = src('src/ui/shell/ThumbBar.tsx'), pill = src('src/ui/deck/PresenterBar.tsx'), gear = src('src/ui/settings/SettingsMenu.tsx');
  assert.ok(/barControls\('top', layout\)/.test(top));
  assert.ok(/barControls\('thumb', layout\)/.test(foot));
  assert.ok(/barControls\('pill'/.test(pill));
  for (const [f, s] of [['TopBar', top], ['ThumbBar', foot], ['PresenterBar', pill], ['SettingsMenu', gear]] as const) {
    assert.ok(!/UI\.menus\.thumbTabs/.test(s), `${f} reads the old tab list`);
    assert.ok(!/aria-label="(Previous slide|Next slide|Settings|Search|Treat|Tests|Show)"/.test(s), `${f} types a control's name`);
    assert.ok(!/<I n="(gear|pill|gauge|layers)"|<Icon n="(gear|exit)"/.test(s), `${f} types a control's icon`);
  }
  // the phone's tab and the laptop's button open the same surface through the table's `opens`
  assert.equal(barControl('show').opens, 'show');
  assert.ok(!/toggle\('layers'\)|toggle\('blood'\)|data-tab="layers"/.test(top + foot));
});

test('every opener of a surface says aria-haspopup the one way, the role the shell\'s boxes wear', () => {
  assert.equal(OPENER_POPUP, 'dialog');
  for (const id of Object.keys(SURFACES) as (keyof typeof SURFACES)[]) {
    const o = opener(id, true);
    assert.equal(o['data-opens'], id);
    assert.equal(o['aria-haspopup'], 'dialog', id);
    assert.equal(o['aria-expanded'], true);
    assert.equal(o['aria-controls'], kindOf(id) === 'menu' ? `menu-${id}` : undefined, id);
  }
  // no menu's box says anything but dialog, so no opener may promise "menu"
  assert.ok(/role="dialog"/.test(src('src/ui/surface/Menu.tsx')));
  // (a literal `aria-haspopup` of menu, dialog or true and a hand-typed `data-opens` are the lint rule `opener-literal`'s: scripts/lint-rules.mjs, its pair in tests/lint-rules.test.ts)
});

test('the lens button is a real button, not a div with a role', () => {
  const top = code('src/ui/shell/TopBar.tsx');
  assert.ok(/<button type="button" className="lens-btn" id="btnLayers"/.test(top));
  assert.ok(!/role="button"/.test(top) && !/onKeyDown/.test(top.slice(top.indexOf('function LensButton'), top.indexOf('function ShowButton'))), 'no role, no hand-made Enter and Space');
});

test('the pill ends a talk with the X (Mohammad, 2 Dec 2026), as an icon on every screen', () => {
  assert.equal(barControl('end-talk').icon, 'close');
  for (const l of LAYOUT_CLASSES) assert.equal(barControls('pill', l).at(-1)!.at.pill!.face, 'icon', l);
});

test('the top and thumb bars agree on order: the actions stand in the same order in both (Show is in the figure pill on the top bar and a tab on the foot, as designed), and the gear ends every bar', () => {
  const foot = ids('phone', 'thumb'), top = ids('wide', 'top');
  assert.equal(foot.at(-1), 'settings', 'the gear ends the thumb bar');
  assert.equal(top.at(-1), 'settings', 'the gear ends the top bar');
  const actions = barControls('top', 'wide').filter((c) => c.at.top!.zone === 'actions').map((c) => c.id);
  assert.deepEqual(actions, foot.filter((id) => actions.includes(id)), 'Treat, Tests, Search, the gear: the same four in the same order');
});
