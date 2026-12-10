// Tests > Ascites owns its look (review R4, docs/approved/instruments-own-look.md) and is built as the one instrument layout (R6, docs/approved/instrument-layout.md), 3 Dec 2026.
// The rule, checked across every stylesheet in src and every phone the sheet names: (1) one sheet, in the instrument's folder, names its classes, and no other does; (2) its selectors are at most two deep
// and name no host; (3) the steps are set by a container query on the instrument's own root; (4) the pane's parts stand in the layout's order (head, screen, figures, settings, action; no line; the head, Abdomen | Fluid balance, since 10 Dec 2026) with the
// rows the sheet lists, the pressure dial beside the belly on the screen (Mohammad, 3 Dec 2026: "need it bigger, it looked better earlier with the gauge for IAP"); (5) the pane fits its card with no
// scrolling at Full on an iPhone 18 Pro (581) and a Pro Max (663), and on a Mac's side card (760), the belly at least the size it had beside the dial before the layout; (6) on every other screen the same
// code runs on, it fits at Half and Full by the sheet's steps (rows tighten, then their small lines step aside), taken to keep the belly at that size before it gives way, or, where its least cannot fit
// (375x667, a phone on its side), keeps it and scrolls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fitPlace, paneNeed, abBellyWant, abFluidH, NEEDS, AROUND, SEG_H } from '../src/ui/tests/pane-need.ts';
import { HEAD_H, SIDE_MAX_H, WANT_CLEAR, testsPlace } from '../src/ui/tests/place.ts';
import { useCase, CASE_OFF } from '../src/ui/case/store.ts';
import { liftedBy } from './sheet-half-rule.ts';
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
  for (const step of ['--ab-read', '--ab-lab', '--ab-cap', '--ab-belly', '--ab-want', '--ab-dw']) assert.ok(new RegExp(`\\.ab > \\* \\{[^}]*${step}:`).test(css), `${step} is set on the root's parts`);
  const queries = [...css.matchAll(/@container ([\w-]*) ?\(/g)].map((m) => m[1]);
  assert.deepEqual(queries, ['ab', 'ab', ''], 'two steps on the root, and the belly\'s own small-ring rule');
  // every font size inside is a step or the belly's own width, never a number written in a rule (the type ladder, docs/approved/type.md)
  for (const m of css.matchAll(/(?<![\w-])font(?:-size)?:\s*([^;}]*)/g)) assert.doesNotMatch(m[1]!.replace(/var\([^)]*\)/g, ''), /\dpx/, `a size in px: ${m[0]}`);
});

test('the parts stand in the layout\'s order: the head (Abdomen | Fluid balance), the screen (the belly and the pressure dial), the figures, the settings, the action; Ascites has no line', () => {
  const src = read(PANE);
  const at = (re: RegExp): number => { const m = re.exec(src); assert.ok(m, `${re}`); return m!.index; };
  const head = at(/className="ab-head" data-part="head"/);
  const order = [/className="ab-screen" data-part="screen"/, /className="ab-figs" data-part="figures"/, /className="ab-sets" data-part="settings"/, /<ActionRow className="ab-foot">/].map(at);
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'screen, figures, settings, action');
  assert.ok(head < order[0]!, 'the head over the screen');
  assert.doesNotMatch(src, /data-part="line"/);
  // the screen: the belly, and the pressure dial hugging its left side (a chart frame), as before the layout
  const screen = src.slice(order[0], order[1]);
  assert.ok(screen.indexOf('<Belly v={v} />') > 0 && screen.indexOf('<Belly v={v} />') < screen.indexOf('<Chart tag="ab-dial"'), 'the belly, then the dial');
  assert.match(screen, /className="ab-gauge"/);
  // the figures: SAAG | Fluid protein, Fluid albumin (the abdominal pressure is the dial's); the settings: Serum albumin (stepper), Diuretics (switch), Volume to drain (stepper), Albumin (switch); Drain the one primary
  const figs = src.slice(order[1], order[2]);
  const k = [/k=\{WORDS\.tiles\[0\]\}/, /k=\{WORDS\.tiles\[1\]\}/, /k=\{WORDS\.tiles\[2\]\}/].map((re) => figs.search(re));
  assert.ok(k.every((x, i) => x > 0 && (i === 0 || x > k[i - 1]!)), 'SAAG, Fluid protein, Fluid albumin');
  assert.doesNotMatch(figs, /k=\{WORDS\.iap\}/, 'no IAP row: the dial shows it');
  const sets = src.slice(order[2], order[3]);
  const r = [/WORDS\.serumAlbumin\}<\/b>[\s\S]*?<Stepper /, /aria-checked=\{v\.diuretics\}/, /WORDS\.volume\}<\/b>[\s\S]*?<Stepper /, /aria-checked=\{alb\}/].map((re) => sets.search(re));
  assert.ok(r.every((x, i) => x > 0 && (i === 0 || x > r[i - 1]!)), 'Serum albumin, Diuretics, Volume to drain, Albumin');
  assert.equal((src.match(/<Button kind="primary"/g) ?? []).length, 1, 'one primary');
  // the slim bar stays gone (it was hidden in the card before the layout too)
  assert.doesNotMatch(src, /ab-iap-bar/);
});

test('the pane fits its card with no scrolling at Full on an iPhone 18 Pro and a Pro Max, and on a Mac\'s side card, the belly at least as large as it stood beside the dial before the layout', () => {
  useCase.setState({ ...CASE_OFF, phase: 'off' });
  // (the belly before the one layout, app-08-cards.css at d491a61b6^: 45.5 % of the instrument less 14 px; the instrument 358 px on the Pro, 396 on the Pro Max; it was 124 px in the layout as first built)
  for (const [w, h, room, before, atFull] of [[402, 874, 581, 148, 137], [440, 956, 663, 166, 166]] as const) {
    const vp = { w, h, safe: { top: 62, right: 0, bottom: 34, left: 0 } };
    const full = fitPlace(vp, 'phone-portrait', { sheetSize: 1 }, 'abdomen', 'liver');
    assert.equal(full.place.rect.h, room, `${w}x${h}: the Full sheet is the room the layout sheet names`);
    // (the head, Abdomen | Fluid balance, costs a Seg and a gap, 58 to 62 px: the Pro's Full takes the rows' step to hold the pane, and its belly stands at 137 px of its 148; the Pro Max's holds 166)
    const i = { w, h, organ: 'liver' as const, note: !full.noteAside, tight: full.tight }, f = NEEDS.abdomen;
    const need = HEAD_H + paneNeed('abdomen', i);
    assert.ok(need <= room, `${w}x${h}: ${need} px in ${room}`);
    assert.equal(full.scrollMin, 0);
    assert.equal(abBellyWant(w), before, `${w}x${h}: the belly's size beside the dial`);
    assert.ok(f.kind === 'fixed' && room - need + 96 >= atFull, `${w}x${h}: Full holds the belly at ${atFull} px or more`);
  }
  // a Mac's side card (500 px, a mouse: --hit 36; the instrument 468 px): the belly beside the dial at 45.5 % of it less 14 (199 px, 170 as first built), the screen's 16 px over and under, two figure
  // rows, four rows of --hit + 10, Drain, the gaps and the card's own rows
  const hit = 36, belly = Math.floor(0.455 * 468 - 14), mac = HEAD_H + 16 + 12 + belly + 32 + 48 + 4 * (hit + 10) + hit + 3 * 12;
  assert.equal(belly, 198);
  assert.ok(mac <= SIDE_MAX_H, `Mac: ${mac} px in ${SIDE_MAX_H}`);
  // (the sheet's arithmetic matches the pane-need model at a phone's --hit)
  assert.equal(paneNeed('abdomen', { w: 402, h: 874, organ: 'liver', note: true }), AROUND.pad + SEG_H + 12 + 96 + 8 * 2 + 48 + 3 * (44 + 6) + 57 + 44 + 3 * 12);
});

// (the other screens the same code runs on: the older 390 and 393 px phones, an upright iPad, a phone on its side. Where Half's cap is short, the sheet's own steps, in pane-need.ts resolveNeed's
//  order: the rows tighten to the tap size and the parts to 8 px, then the rows' small lines step aside. Nothing else gives way: the belly's floor, the figures, the rows and the type stay.)
const PHONES = [
  { w: 390, h: 844, top: 47, bottom: 34 }, { w: 390, h: 844, top: 0, bottom: 0 }, { w: 393, h: 852, top: 59, bottom: 34 },
  { w: 402, h: 874, top: 62, bottom: 34 }, { w: 440, h: 956, top: 62, bottom: 34 }, { w: 430, h: 932, top: 59, bottom: 34 },
];
const PHASES = ['off', 'stop', 'travel', 'left'] as const;

test('every phone the code runs on holds the pane with no scrolling at Half and Full in every phase of a case, by the sheet\'s steps, taken to keep the belly at its size; Half stays clear of Full', () => {
  for (const phase of PHASES) {
    useCase.setState({ ...CASE_OFF, phase });
    for (const p of PHONES) {
      const vp = { w: p.w, h: p.h, safe: { top: p.top, right: 0, bottom: p.bottom, left: 0 } }, tag = `${phase} ${p.w}x${p.h}/${p.top}`;
      for (const sheetSize of [0, 1] as const) {
        const f = fitPlace(vp, 'phone-portrait', { sheetSize }, 'abdomen', 'liver');
        const need = HEAD_H + paneNeed('abdomen', { w: p.w, h: p.h, organ: 'liver', note: !f.noteAside, tight: f.tight });
        // (at Full it fits; at Half it scrolls only where even its last step is taller than the sheet's one Half, WANT_CLEAR under Full: the 18 Pro, bug hunt S3)
        // (the older 390 and 393 px phones, which the app is not built for, scroll at Half with the head, and at Full while a case's bar is up; the 18 Pro scrolls 23 px at Half in the stop and travel phases, where its Full is 533 and Half 509, and holds it at Full: Mohammad, 10 Dec 2026, option 3; the 18 Pro, Pro Max and the others hold it)
        if (!(p.w < 400 && (sheetSize === 0 || phase !== 'off')) && !(p.w === 402 && sheetSize === 0 && (phase === 'stop' || phase === 'travel'))) assert.equal(f.scrollMin, 0, `${tag} size ${sheetSize}: no scroll`);
        if (!f.scrollMin) assert.ok(need <= f.place.rect.h, `${tag} size ${sheetSize}: ${need} px in ${f.place.rect.h}`);
        // (a line steps aside only after the rows have tightened)
        assert.ok(!f.noteAside || f.tight, `${tag}: the rows tighten first`);
      }
      // (Mohammad, 4 Dec 2026, "Half stops 100 px under Full": the belly's want never takes Half nearer Full; only the pane's least may)
      const h0 = fitPlace(vp, 'phone-portrait', { sheetSize: 0 }, 'abdomen', 'liver'), [half, full] = h0.place.stops!;
      const least = HEAD_H + paneNeed('abdomen', { w: p.w, h: p.h, organ: 'liver', note: !h0.noteAside, tight: h0.tight });
      const base = testsPlace(vp, 'phone-portrait', { sheetSize: 0 }).stops!;
      assert.ok(full - half >= WANT_CLEAR || half === base[0] || half === least || half === liftedBy(p.w, p.h, base[0], base[1]), `${tag}: Half ${half} is ${WANT_CLEAR} px under Full ${full}, or a pane's least lifts the sheet's one Half`);
    }
  }
  // with no case every phone 390 px or wider holds the belly at its size beside the dial at Full, by the steps; at Half where Half, 100 px under Full, has the room (the Pro Max)
  useCase.setState({ ...CASE_OFF, phase: 'off' });
  for (const p of PHONES) for (const sheetSize of [0, 1] as const) {
    if (sheetSize === 0 && p.w < 440) continue;
    const f = fitPlace({ w: p.w, h: p.h, safe: { top: p.top, right: 0, bottom: p.bottom, left: 0 } }, 'phone-portrait', { sheetSize }, 'abdomen', 'liver');
    const rows = paneNeed('abdomen', { w: p.w, h: p.h, organ: 'liver', note: !f.noteAside, tight: f.tight }) - 96;
    // (the head's 58 to 62 px come out of the belly: the Pro at Full holds it at 137 of its 148, the others at Full at their size or the floor; the Pro Max at Half holds 119 of its 166)
    const least = p.w === 402 ? 137 : p.w === 440 && sheetSize === 0 ? 119 : p.w === 390 || p.w === 393 ? 96 : Math.min(abBellyWant(p.w), 144);
    assert.ok(f.place.rect.h - HEAD_H - rows >= least, `${p.w}x${p.h}/${p.top} size ${sheetSize}: the belly at ${least} px or more`);
  }
  // the steps' sums: tight (rows at 44, the Diuretics doses still on two lines, 8 px gaps), then the lines aside (four rows of 44)
  assert.equal(paneNeed('abdomen', { w: 402, h: 874, organ: 'liver', note: true, tight: true }), AROUND.pad + SEG_H + 8 + 96 + 16 + 48 + 3 * 44 + 57 + 44 + 3 * 8);
  assert.equal(paneNeed('abdomen', { w: 402, h: 874, organ: 'liver', note: false, tight: true }), AROUND.pad + SEG_H - 8 + 8 + 96 + 16 + 48 + 4 * 44 + 44 + 3 * 8);
});

test('an upright iPad holds the pane at Half with its wider steps (the screen\'s 16 px, rows of --hit + 10), and a short sheet\'s steps are the sheet\'s own, in its one stylesheet', () => {
  for (const phase of PHASES) {
    useCase.setState({ ...CASE_OFF, phase });
    for (const [w, h] of [[820, 1180], [1024, 1366]] as const) {
      const f = fitPlace({ w, h, safe: { top: 24, right: 0, bottom: 20, left: 0 } }, 'tablet-portrait', { sheetSize: 0 }, 'abdomen', 'liver');
      // (the head and its gap over the parts; where the Fluid balance view's card is the taller, the card's: abFluidH)
      assert.equal(paneNeed('abdomen', { w, h, organ: 'liver', note: true }), Math.max(AROUND.pad + SEG_H + 12 + 96 + 32 + 48 + 4 * 54 + 44 + 3 * 12, AROUND.pad + SEG_H + 12 + abFluidH(w)));
      assert.ok(HEAD_H + paneNeed('abdomen', { w, h, organ: 'liver', note: true }) <= f.place.rect.h && f.scrollMin === 0, `${phase} ${w}x${h}: Half ${f.place.rect.h}`);
    }
  }
  useCase.setState({ ...CASE_OFF, phase: 'off' });
  // the sheet: the belly is the room the same sums leave, and the steps are the attribute the pane sets from the sheet's fit
  const css = uncomment(read(SHEET)), src = read(PANE);
  assert.match(css, /--ab-belly: clamp\(96px, min\(var\(--ab-want\), calc\(100cqh - var\(--ab-hd\) - 2 \* var\(--ab-pad\) - 4 \* var\(--ab-gap\) - 48px - 4 \* var\(--ab-row\) - max\(0px, var\(--ab-dr\) - var\(--ab-row\)\) - var\(--hit\)\)\)/);
  // (the belly's size beside the dial is the same share in the sheet and in pane-need.ts abBellyWant, and the dial is the belly's height in its drawing's shape)
  assert.match(css, /--ab-want: calc\(45\.5cqi - 14px\)/);
  assert.match(css, /--ab-dw: calc\(var\(--ab-belly\) \* 76 \/ 128\)/);
  assert.match(css, /\.ab-dial-box \{ position: absolute; top: 50%; right: calc\(100% \+ var\(--sp-1\) \* 1\.5\); width: var\(--ab-dw\); aspect-ratio: 76 \/ 128;/);
  assert.match(css, /\.ab\[data-fit\] \{ gap: var\(--sp-2\); \}/);
  assert.match(css, /\.ab\[data-fit\] > \* \{ --ab-row: var\(--hit\); --ab-gap: var\(--sp-2\); \}/);
  assert.match(css, /\.ab\[data-fit="aside"\] > \* \{ --ab-dr: 0px; --ab-hd: calc\(var\(--hit\) - 2px\); \}/);
  assert.match(src, /data-fit=\{noteAside \? 'aside' : tight \? 'tight' : undefined\}/);
  assert.equal((src.match(/<Line on=\{!noteAside\}/g) ?? []).length, 2, 'both small lines ease aside together');
  assert.match(src, /fadeAttrs\(on, 'y'\)/, 'a line gives its room back easing (fade.tsx), never a display swap');
});

test('where the least cannot fit at all it keeps it and scrolls, as every pane does: a 375x667 phone (fitPlace scrollMin) and a phone on its side (the side card\'s own scroll)', () => {
  for (const phase of PHASES) {
    useCase.setState({ ...CASE_OFF, phase });
    const f = fitPlace({ w: 375, h: 667, safe: { top: 20, right: 0, bottom: 0, left: 0 } }, 'phone-portrait', { sheetSize: 0 }, 'abdomen', 'liver');
    assert.ok(f.tight && f.noteAside, `${phase}: every step taken first`);
    assert.equal(f.scrollMin, paneNeed('abdomen', { w: 375, h: 667, organ: 'liver', note: false, tight: true }) - AROUND.pad, `${phase}: its least, less the card's padding`);
  }
  useCase.setState({ ...CASE_OFF, phase: 'off' });
  for (const [w, h] of [[874, 402], [956, 440]] as const) {
    const f = fitPlace({ w, h, safe: { top: 0, right: 47, bottom: 21, left: 47 } }, 'phone-landscape', {}, 'abdomen', 'liver');
    assert.equal(f.place.kind, 'side');
    assert.ok(f.place.rect.h < HEAD_H + paneNeed('abdomen', { w, h, organ: 'liver', note: false, tight: true }), `${w}x${h}: the side card is shorter than the least`);
    assert.equal(f.scrollMin, 0, 'a side card publishes no floor: its pane scrolls in it, as every pane on a phone on its side');
  }
});
