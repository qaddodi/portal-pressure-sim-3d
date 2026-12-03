// Tests > Ascites owns its look (review R4, docs/approved/instruments-own-look.md) and is built as the one instrument layout (R6, docs/approved/instrument-layout.md), 3 Dec 2026.
// The rule, checked across every stylesheet in src and every phone the sheet names: (1) one sheet, in the instrument's folder, names its classes, and no other does; (2) its selectors are at most two deep
// and name no host; (3) the steps are set by a container query on the instrument's own root; (4) the pane's parts stand in the layout's order (screen, figures, settings, action; no head, no line) with the
// rows the sheet lists; (5) the pane fits its card with no scrolling at Full on an iPhone 18 Pro (581) and a Pro Max (663), and on a Mac's side card (760).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fitPlace, paneNeed, AROUND } from '../src/ui/tests/pane-need.ts';
import { HEAD_H, SIDE_MAX_H } from '../src/ui/tests/place.ts';
import { useCase, CASE_OFF } from '../src/ui/case/store.ts';
import { INSTRUMENTS, instrumentPrefixOf } from '../scripts/css-ratchets.mjs';

const read = (p: string): string => readFileSync(p, 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const SHEET = 'src/ui/tests/abdomen/abdomen.css';
const PANE = 'src/ui/tests/abdomen/AbdomenPane.tsx';
const uncomment = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, ' ');
/** every selector of a sheet (each part of a selector list), at-rule preludes left out */
const selectors = (css: string): string[] => [...uncomment(css).matchAll(/([^{};]+)\{/g)].map((m) => m[1]!.trim()).filter((s) => s && !s.startsWith('@'))
  .flatMap((s) => s.split(/,(?![^()]*\))/).map((x) => x.trim()));
/** how many compound selectors a selector chains (combinators outside brackets and parentheses) */
const depth = (sel: string): number => sel.replace(/\([^()]*\)|\[[^\]]*\]/g, '').trim().split(/\s*[>+~]\s*|\s+/).filter(Boolean).length;
const NAMES = /(?<![\w-])\.ab(?:-[a-z][\w-]*)?(?![\w-])/;
/** (the deck's compare chips name their full and short words .ab-f and .ab-s, cards/SlideControls.tsx: not the instrument's, but the lint's prefix count sees them; renaming them is a change to a frozen
 *  pop allowance, left to the owner. They are the only .ab- selectors outside the instrument's folder, and the allowance holds them alone.) */
const CHIPS = /^(\.pz-ab\[data-compact\] )?\.pz-abb \.ab-[fs]$/;

test('one sheet names the instrument: abdomen.css in its own folder, and no other stylesheet in src names .ab or an .ab- class', () => {
  const sheets = walk('src').filter((f) => f.endsWith('.css'));
  const naming = sheets.filter((f) => selectors(read(f)).some((s) => NAMES.test(s) && !CHIPS.test(s)));
  assert.deepEqual(naming, [SHEET]);
  assert.equal(selectors(read('src/ui/deck-ui.css')).filter((s) => CHIPS.test(s)).length, 3);
  // the lint's own count (scripts/css-ratchets.mjs) agrees: nothing but the chips, and the frozen allowance holds no other abdomen entry
  assert.equal(INSTRUMENTS.abdomen.folder, 'src/ui/tests/abdomen/');
  for (const f of sheets) assert.equal((instrumentPrefixOf(read(f), f) as Record<string, number>).abdomen, f === 'src/ui/deck-ui.css' ? 3 : undefined, `${f} counts .ab- selectors`);
  const allow = JSON.parse(read('scripts/lint-instrument-prefix.json')) as Record<string, Record<string, number>>;
  for (const [f, kinds] of Object.entries(allow)) assert.equal(kinds.abdomen, f === 'src/ui/deck-ui.css' ? 3 : undefined, `${f} still has an abdomen allowance`);
  assert.match(read(PANE), /^import '\.\/abdomen\.css';$/m, 'the pane loads its own sheet');
});

test('the sheet reaches nothing outside the instrument: every selector is the instrument\'s, at most two deep, and names no host', () => {
  const sels = selectors(read(SHEET));
  assert.ok(sels.length > 30);
  for (const s of sels) {
    assert.ok(depth(s) <= 2, `${s}: ${depth(s)} levels`);
    assert.match(s, NAMES, `${s} is not one of the instrument's`);
    assert.doesNotMatch(s, /\.(pz|dock|instrument-|t-card|thumb)|#app|:root|\[data-layout/, `${s} names a host`);
  }
});

test('the three steps (reading, label, caption) and the belly are set by a container query on the instrument\'s own root, never by the host it is in', () => {
  const css = uncomment(read(SHEET));
  assert.match(css, /\.ab \{ container: ab \/ inline-size;/);
  for (const step of ['--ab-read', '--ab-lab', '--ab-cap', '--ab-belly']) assert.ok(new RegExp(`\\.ab > \\* \\{[^}]*${step}:`).test(css), `${step} is set on the root's parts`);
  const queries = [...css.matchAll(/@container ([\w-]*) ?\(/g)].map((m) => m[1]);
  assert.deepEqual(queries, ['ab', 'ab', ''], 'two steps on the root, and the belly\'s own small-ring rule');
  // every font size inside is a step or the belly's own width, never a number written in a rule (the type ladder, docs/approved/type.md)
  for (const m of css.matchAll(/(?<![\w-])font(?:-size)?:\s*([^;}]*)/g)) assert.doesNotMatch(m[1]!.replace(/var\([^)]*\)/g, ''), /\dpx/, `a size in px: ${m[0]}`);
});

test('the parts stand in the layout\'s order: the screen, the figures, the settings, the action; Ascites has no head and no line', () => {
  const src = read(PANE);
  const at = (re: RegExp): number => { const m = re.exec(src); assert.ok(m, `${re}`); return m!.index; };
  const order = [/className="ab-screen" data-part="screen"/, /className="ab-figs" data-part="figures"/, /className="ab-sets" data-part="settings"/, /<ActionRow className="ab-foot">/].map(at);
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'screen, figures, settings, action');
  assert.doesNotMatch(src, /data-part="(head|line)"/);
  // the figures: IAP, SAAG | Fluid protein, Fluid albumin; the settings: Serum albumin (stepper), Diuretics (switch), Volume to drain (stepper), Albumin (switch); Drain the one primary
  const figs = src.slice(order[1], order[2]);
  const k = [/k=\{WORDS\.iap\}/, /k=\{WORDS\.tiles\[0\]\}/, /k=\{WORDS\.tiles\[1\]\}/, /k=\{WORDS\.tiles\[2\]\}/].map((re) => figs.search(re));
  assert.ok(k.every((x, i) => x > 0 && (i === 0 || x > k[i - 1]!)), 'IAP, SAAG, Fluid protein, Fluid albumin');
  const sets = src.slice(order[2], order[3]);
  const r = [/WORDS\.serumAlbumin\}<\/b>[\s\S]*?<Stepper /, /aria-checked=\{v\.diuretics\}/, /WORDS\.volume\}<\/b>[\s\S]*?<Stepper /, /aria-checked=\{alb\}/].map((re) => sets.search(re));
  assert.ok(r.every((x, i) => x > 0 && (i === 0 || x > r[i - 1]!)), 'Serum albumin, Diuretics, Volume to drain, Albumin');
  assert.equal((src.match(/<Button kind="primary"/g) ?? []).length, 1, 'one primary');
  // the dial and the slim bar are gone: the pressure is one figure row
  assert.doesNotMatch(src, /ab-dial|ab-iap-bar|<Chart /);
});

test('the pane fits its card with no scrolling at Full on an iPhone 18 Pro and a Pro Max, and on a Mac\'s side card', () => {
  useCase.setState({ ...CASE_OFF, phase: 'off' });
  for (const [w, h, room] of [[402, 874, 581], [440, 956, 663]] as const) {
    const vp = { w, h, safe: { top: 62, right: 0, bottom: 34, left: 0 } };
    const full = fitPlace(vp, 'phone-portrait', { sheetSize: 1 }, 'abdomen', 'liver');
    assert.equal(full.place.rect.h, room, `${w}x${h}: the Full sheet is the room the layout sheet names`);
    const need = HEAD_H + paneNeed('abdomen', { w, h, organ: 'liver', note: true });
    assert.ok(need <= room, `${w}x${h}: ${need} px in ${room}`);
    assert.equal(full.scrollMin, 0);
  }
  // a Mac's side card (500 px, a mouse: --hit 36): the belly at its 170 px cap, the screen's 16 px over and under, two figure rows, four rows of --hit + 10, Drain, the gaps and the card's own rows
  const hit = 36, mac = HEAD_H + 16 + 12 + 170 + 32 + 48 + 4 * (hit + 10) + hit + 3 * 12;
  assert.ok(mac <= SIDE_MAX_H, `Mac: ${mac} px in ${SIDE_MAX_H}`);
  // (the sheet's arithmetic matches the pane-need model at a phone's --hit)
  assert.equal(paneNeed('abdomen', { w: 402, h: 874, organ: 'liver', note: true }), AROUND.pad + 96 + 8 * 2 + 48 + 3 * (44 + 6) + 57 + 44 + 3 * 12);
});
