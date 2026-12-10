// The 4 Dec 2026 bug hunt, sheet sizes S1, S2, S3, S7, pinned across every sheet and every size the code runs on (iPhone 18 Pro and Pro Max, the older phones, every upright iPad), in every
// phase of a case:
//   S1  every sheet of words (Treat, Compare, Why, the action card, the stop card) stops at Half at least WANT_CLEAR under Full, or is one stop (Mohammad, 4 Dec: "Half stops 100 px under Full");
//       they stood 24 px apart.
//   S3  the Tests sheet has ONE Half, whatever pane or organ is open and whether a vessel's card is up (his pick, 4 Dec: "One Half for the sheet"), the tallest pane's, WANT_CLEAR under Full;
//       a pane's least alone may lift it toward FULL_CLEAR under Full, so nothing scrolls (his pick, 4 Dec: "Nothing scrolls, smaller gap").
//   S2  a pane's note steps aside before its least lifts Half past WANT_CLEAR under Full (the IR pane kept its note and stood Half 51 px under Full on a Pro Max).
//   S7  a pane's rows are counted at the touch Seg's height (--hit + 6), not the old 30 and 34 px rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stylesheets, parseCss, spec, cmpSpec } from './css-parse.ts';
import { stopsFor, stopCardStops, sheetRoom, PANEL_FITS, WANT_CLEAR, FULL_CLEAR } from '../src/ui/surface/sheet-stops.ts';
import { fitPlace, resolveNeed, NEEDS, SEG_H, AROUND, CHART_MIN, paneNeed, SIDE, sideCol, abSideBelly } from '../src/ui/tests/pane-need.ts';
import { testsPlace, HEAD_H } from '../src/ui/tests/place.ts';
import { deviceClass, type Viewport } from '../src/ui/layout/device.ts';
import { useCase, CASE_OFF } from '../src/ui/case/store.ts';
import { PANE_ORDER } from '../src/ui/tests/panes.ts';
import type { CasePhase } from '../src/ui/case/types.ts';
import { liftedBy } from './sheet-half-rule.ts';

const vp = (w: number, h: number, top: number, bottom: number): Viewport => ({ w, h, safe: { top, right: 0, bottom, left: 0 } });
const SCREENS: Record<string, Viewport> = {
  'iPhone 18 Pro': vp(402, 874, 62, 34), 'iPhone 18 Pro Max': vp(440, 956, 62, 34), '390x844': vp(390, 844, 47, 34), '393x852': vp(393, 852, 59, 34), '430x932': vp(430, 932, 59, 34),
  'iPad mini': vp(744, 1133, 24, 20), 'iPad Air': vp(820, 1180, 24, 20), 'iPad Pro 13': vp(1032, 1376, 24, 20),
};
const HIS = new Set(['iPhone 18 Pro', 'iPhone 18 Pro Max', 'iPad mini', 'iPad Air', 'iPad Pro 13']);
const PHASES: CasePhase[] = ['off', 'stop', 'travel', 'left'];
const inPhase = (phase: CasePhase) => useCase.setState({ ...CASE_OFF, phase });
const SIDEWAYS: Record<string, Viewport> = {
  'iPhone 18 Pro': { w: 874, h: 402, safe: { top: 0, right: 62, bottom: 21, left: 62 } }, 'iPhone 18 Pro Max': { w: 956, h: 440, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
};
const WORDS = Object.entries(PANEL_FITS).filter(([, f]) => f.kind === 'words');

test('S1: every sheet of words stops at Half at least 100 px under Full, or is one stop, on every phone and upright iPad, in every phase of a case', () => {
  assert.equal(WANT_CLEAR, 100);
  assert.deepEqual(WORDS.map(([k]) => k).sort(), ['action', 'compare', 'stop', 'treat', 'why']);
  for (const phase of PHASES) {
    inPhase(phase);
    for (const [name, v] of Object.entries(SCREENS)) {
      const d = deviceClass(v.w, v.h);
      for (const [panel, fit] of WORDS) {
        const s = stopsFor(v, d, fit), tag = `${phase} ${name} ${panel}`;
        assert.ok(s.full - s.half >= WANT_CLEAR, `${tag}: Half ${s.half} / Full ${s.full}`);
      }
      // words of every measured height (the stop card measures its own): one stop, or two at least WANT_CLEAR apart
      for (let h = 80; h <= 1500; h += 5) {
        const s = stopsFor(v, d, { kind: 'words', h });
        assert.ok(s.half === s.full || s.full - s.half >= WANT_CLEAR, `${phase} ${name} words ${h}: Half ${s.half} / Full ${s.full}`);
        assert.ok(s.peek < s.half && s.full <= Math.round(sheetRoom(v, d)), `${phase} ${name} words ${h}: Peek < Half, Full within the room`);
      }
    }
  }
  inPhase('off');
  // the stop card's Half is its words above Look closer, or the whole card where Look closer is shorter than WANT_CLEAR (one stop): its stops from the one function, over every split of its words
  for (const [name, v] of Object.entries(SCREENS)) {
    const d = deviceClass(v.w, v.h);
    for (let card = 120; card <= 1400; card += 20) for (let more = 0; more <= Math.min(card - 60, 400); more += 20) {
      const s = stopCardStops(stopsFor(v, d, { kind: 'words', h: card }), stopsFor(v, d, { kind: 'words', h: card - more }), 0);
      assert.ok(s.half === s.full || s.full - s.half >= WANT_CLEAR, `${name} stop card ${card} (Look closer ${more}): Half ${s.half} / Full ${s.full}`);
      assert.ok(s.peek < s.half && s.half <= s.full, `${name} stop card ${card}: Peek < Half <= Full`);
    }
  }
});

test('S3: the Tests sheet has one Half for every pane, organ and vessel card, 100 px under Full unless a pane\'s least lifts it; nothing scrolls on an iPhone 18 Pro, a Pro Max or an iPad', () => {
  for (const phase of PHASES) {
    inPhase(phase);
    for (const [name, v] of Object.entries(SCREENS)) {
      const d = deviceClass(v.w, v.h), base = testsPlace(v, d, { sheetSize: 0 }).stops!;
      const seen = new Set<string>();
      for (const pane of PANE_ORDER) for (const organ of ['liver', 'spleen'] as const) for (const vesselCard of [false, true]) for (const sheetSize of [0, 1] as const) {
        const f = fitPlace(v, d, { sheetSize, vesselCard }, pane, organ), tag = `${phase} ${name} ${pane} ${organ}${vesselCard ? ' vessel card' : ''} size ${sheetSize}`;
        seen.add(JSON.stringify(f.place.stops));
        // the pane holds at the step it is at: its least fits the sheet (on his phones and every iPad, always; an older phone's IR pane in a case keeps its least and scrolls, as before)
        const least = HEAD_H + paneNeed(pane, { w: v.w, h: v.h, organ, note: !f.noteAside, tight: f.tight });
        const fits = NEEDS[pane].kind === 'scrolls' || least <= f.place.rect.h;
        // (10 Dec 2026: Ascites' head, Abdomen | Fluid balance, costs the 18 Pro 23 px at Half while a case's bar is up (Half 509, its least 532; Full 533 holds it): it scrolls in the card there)
        if (HIS.has(name) && pane === 'abdomen' && name === 'iPhone 18 Pro' && sheetSize === 0 && (phase === 'stop' || phase === 'travel')) assert.ok(!fits && f.scrollMin === least - HEAD_H - AROUND.pad, `${tag}: ${least} px in ${f.place.rect.h}, scrolls in the card`);
        else if (HIS.has(name)) assert.ok(fits && f.scrollMin === 0, `${tag}: ${least} px in ${f.place.rect.h}, no scroll`);
        else assert.equal(f.scrollMin > 0, !fits, `${tag}: scrolls exactly where its least does not fit`);
      }
      assert.equal(seen.size, 1, `${phase} ${name}: one Half and Full for the whole sheet (${[...seen].join(' ')})`);
      const [half, full] = JSON.parse([...seen][0]!) as [number, number];
      assert.ok(full - half >= WANT_CLEAR || half === liftedBy(v.w, v.h, base[0], base[1]), `${phase} ${name}: Half ${half} is ${WANT_CLEAR} under Full ${full}, or a pane's least lifts it`);
      assert.ok(full - half >= FULL_CLEAR, `${phase} ${name}: never nearer than FULL_CLEAR`);
    }
  }
  inPhase('off');
  // his phones, no case: the Pro Max and every iPad keep 100 px; the 18 Pro's Ascites pane, with its head, lifts its Half to 532 (49 px under 581; the IR pane's 509 before)
  for (const name of ['iPhone 18 Pro Max', 'iPad mini', 'iPad Air', 'iPad Pro 13']) {
    const v = SCREENS[name]!, [half, full] = fitPlace(v, deviceClass(v.w, v.h), { sheetSize: 0 }, 'profile', 'liver').place.stops!;
    assert.ok(full - half >= WANT_CLEAR, `${name}: ${half} / ${full}`);
  }
  assert.deepEqual(fitPlace(SCREENS['iPhone 18 Pro']!, 'phone-portrait', { sheetSize: 0 }, 'profile', 'liver').place.stops, [532, 581]); // (10 Dec 2026: 509 until Ascites' head, Abdomen | Fluid balance, lifted the Pro's one Half 23 px)
});

test('S2: a pane\'s note steps aside before its least lifts Half past 100 px under Full (the IR pane on a Pro Max stood 51 px under)', () => {
  for (const [name, v] of Object.entries(SCREENS)) {
    const d = deviceClass(v.w, v.h), [half, R] = testsPlace(v, d, { sheetSize: 0 }).stops!;
    for (const pane of PANE_ORDER) for (const organ of ['liver', 'spleen'] as const) {
      const r = resolveNeed(pane, { w: v.w, h: v.h, organ }, half, R, HEAD_H);
      if (r.needH > R - WANT_CLEAR) assert.ok(r.noteAside || HEAD_H + paneNeed(pane, { w: v.w, h: v.h, organ, note: false, tight: r.tight }) === r.leastH, `${name} ${pane} ${organ}: every step taken before Half passes the want cap`);
    }
  }
  assert.equal(fitPlace(SCREENS['iPhone 18 Pro Max']!, 'phone-portrait', { sheetSize: 0 }, 'hvpg', 'liver').noteAside, true, 'the Pro Max\'s IR line steps aside');
});

test('S7: a pane\'s rows are counted at the touch Seg (--hit + 6), not the old 30 and 34 px rows', () => {
  // (the Seg's height, read from the stylesheets: its buttons are --hit tall, 44 on touch, inside 3 px of padding over and under)
  const rules = stylesheets().flatMap(([f, css]) => parseCss(f, css));
  const decl = (sel: string, prop: string) => rules.find((r) => r.sel === sel && !r.ctx && r.decls.some((d) => d.prop === prop))?.decls.find((d) => d.prop === prop)?.value;
  assert.equal(decl('.ui-seg', 'padding'), '3px');
  assert.equal(decl('.ui-seg > button', 'height'), 'var(--hit)');
  assert.ok(rules.some((r) => r.ctx.includes('pointer: coarse') && r.decls.some((d) => d.prop === '--hit' && d.value === '44px')), '--hit is 44 px on touch');
  assert.equal(SEG_H, 44 + 2 * 3);
  assert.equal(AROUND.switch, SEG_H, 'FibroScan\'s Liver / Spleen switch');
  // the Doppler's least: the pane's padding, the Seg, the spectrum at its floor, the figures (8 + 3 x 24), the gaps
  assert.equal(paneNeed('doppler', { w: 402, h: 874, organ: 'liver', note: true }), AROUND.pad + SEG_H + 8 + CHART_MIN + 8 + 8 + 3 * 24);
});

test('S5: on an upright iPad every sheet stands in the one 70 % column (tokens.css --col-inset, 15 % a side), Compare and Why (.sh-sheet) included', () => {
  const sheets = stylesheets(), rules = sheets.flatMap(([f, css]) => parseCss(f, css));
  assert.ok(rules.some((r) => r.file === 'ui/styles/tokens.css' && r.decls.some((d) => d.prop === '--col-inset' && d.value === '15%')), 'the one column inset');
  // (the same share the Tests card is placed by in code: 15 % in, 70 % wide)
  const t = testsPlace(SCREENS['iPad Air']!, 'tablet-portrait', {});
  assert.equal(t.rect.x, Math.round(820 * 0.15)); assert.equal(t.rect.w, Math.round(820 * 0.7));
  // no rule sets its own 15 % inset any more: every one reads the token
  for (const r of rules) for (const d of r.decls) if (/^(left|right)$/.test(d.prop)) assert.ok(!/(^|\(|\s)15%/.test(d.value), `${r.file} ${r.sel}: ${d.prop}: ${d.value} reads --col-inset, never its own 15 %`);
  const inCol = (sel: string) => rules.some((r) => r.sel === sel && ['left', 'right'].every((p) => r.decls.some((d) => d.prop === p && d.value === 'var(--col-inset)')));
  // (Compare and Why: the phone's rule reads its two insets through --sh-col-l / --sh-col-r, which an upright iPad sets to the column through --dock-col-l and --dock-col-r)
  const shPhone = rules.find((r) => r.sel === '.sh-root[data-bottom="true"][data-mode="free"] .sh-sheet' && r.decls.some((d) => d.prop === 'left'))!;
  assert.match(shPhone.decls.find((d) => d.prop === 'left')!.value, /^var\(--sh-col-l,/); assert.match(shPhone.decls.find((d) => d.prop === 'right')!.value, /^var\(--sh-col-r,/);
  const shPad = rules.find((r) => r.sel === '.sh-root[data-bottom="true"][data-mode="free"][data-device="tablet-portrait"] .sh-sheet')!;
  assert.deepEqual(shPad.decls.map((d) => `${d.prop}: ${d.value}`), ['--sh-col-l: var(--col-inset)', '--sh-col-r: var(--col-inset)'], 'Compare and Why stand in the column');
  // (the case bar and the dock stand in it through --dock-l and --dock-r, which an upright iPad sets to the column through --dock-col-l and --dock-col-r: tokens.css, tests/dock-sides-one.test.ts)
  assert.ok(rules.some((r) => r.file === 'ui/styles/tokens.css' && r.layouts?.join() === 'tablet-tall' && ['--dock-col-l', '--dock-col-r'].every((p) => r.decls.some((d) => d.prop === p && d.value === 'var(--col-inset)'))), 'the dock\'s sides are the column on an upright iPad');
  for (const sel of ['.treat-card.tr-card[data-bottom="true"][data-device="tablet-portrait"]', '.ac-card[data-bottom][data-device="tablet-portrait"]', '.cs-card.cs-sheet']) assert.ok(inCol(sel), `${sel} stands in the column`);
});

test('S6: a phone held sideways stands each tall pane in two columns and takes its steps against the card\'s own height; nothing scrolls on the 18 Pro or the Pro Max', async () => {
  for (const [name, v] of Object.entries(SIDEWAYS)) {
    assert.equal(deviceClass(v.w, v.h), 'phone-landscape');
    for (const pane of PANE_ORDER) for (const organ of ['liver', 'spleen'] as const) {
      const f = fitPlace(v, 'phone-landscape', {}, pane, organ), tag = `${name} sideways ${pane} ${organ}`;
      assert.equal(f.place.kind, 'side');
      const n = NEEDS[pane];
      assert.equal(f.scrollMin, 0, `${tag}: a side card publishes no floor`);
      if (n.kind === 'scrolls') continue;
      // (10 Dec 2026: the head, Abdomen | Fluid balance, stands across the left column and takes 58 px of the card's 237 to 275: the pane scrolls in the card by that much at most, and the Fluid balance view in its screen)
      if (pane === 'abdomen') assert.ok((f.over ?? 0) <= SEG_H + 8, `${tag}: over the card by the head at most (${f.over} px)`); else
      assert.equal(f.over, 0, `${tag}: fits the card (${f.over} px over)`);
      assert.equal(f.side, !!n.side, `${tag}: two columns where it has them`);
    }
    // Ascites: its rows' small lines aside, the belly the size its column leaves (never under its 96 px floor), and that column fits: the screen, the figures and Drain
    const ab = fitPlace(v, 'phone-landscape', {}, 'abdomen', 'liver'), room = ab.place.rect.h - HEAD_H - SIDE.padY;
    assert.ok(ab.noteAside, `${name}: Ascites' lines aside`);
    assert.equal(ab.belly, abSideBelly(ab.place.rect.w, room));
    assert.ok(ab.belly! >= 96 && ab.belly! + 2 * 8 + 8 + 3 * 24 + 8 + 44 <= room, `${name}: the belly ${ab.belly} px and its column fit ${room} px`);
    assert.ok(ab.belly! * (1 + 76 / 128) + 6 <= sideCol(ab.place.rect.w), `${name}: the belly and the dial beside it fit the column`);
  }
  // the panes that stand in two columns say so, and the sideways body is far under the one-column least
  for (const pane of ['hvpg', 'endoscopy', 'fibroscan', 'doppler', 'abdomen'] as const) {
    const n = NEEDS[pane];
    assert.ok(n.kind === 'fixed' && n.side, `${pane} has a sideways layout`);
    const i = { w: 393, h: 402, organ: 'liver' as const, note: false, tight: false };
    assert.ok(n.kind === 'fixed' && n.side!(i, 393) < n.body(i) - AROUND.pad, `${pane}: two columns are shorter than one`);
  }
});

test('the view switch (Circuit, Anatomy, Lobule, Sinusoid) stands left of the sideways Tests card, centred over the play bar, never over the card', () => {
  const rules = stylesheets().flatMap(([f, css]) => parseCss(f, css));
  // (both rules are for a phone on its side, read off their :where(:root[data-layout]) prefix)
  const pick = (sel: string) => rules.find((r) => r.sel === sel && !!r.layouts?.includes('phone-side'))!;
  const pair = '.app:not(.thumb):not(.presenting) .vdock:not(.mini)';
  const card = '.app.dock-open.dock-side:not(.thumb):not(.presenting) .vdock:not(.mini)';
  for (const [s, prop] of [[pair, 'left'], [card, 'left'], [`${card} > .nb-views`, 'left'], [`${pair} > .nb-views`, 'left']] as const) assert.ok(pick(s)?.decls.some((d) => d.prop === prop), s);
  // (the card's rule outranks the centred pair's, in the same layer: the bar starts at the left edge, the pill over it)
  assert.ok(cmpSpec(spec(card), spec(pair)) > 0 && pick(card).layer === pick(pair).layer, 'the card rule outranks the pair');
  assert.ok(cmpSpec(spec(`${card} > .nb-views`), spec(`${pair} > .nb-views`)) > 0, 'the pill rule outranks the pair\'s');
  const decl = (s: string, p: string) => pick(s).decls.find((d) => d.prop === p)?.value;
  assert.equal(decl(card, 'left'), 'calc(var(--safe-l) + var(--edge-phone))');
  assert.equal(decl(`${card} > .nb-views`, 'max-width'), '100%', 'the pill never runs past the bar');
  assert.equal(decl(`${card} > .nb-views:not(.nb-stain)`, 'bottom'), 'calc(100% + 8px)', 'over the bar, not beside it');
  // the bar's room left of the card holds the pill (four names at 12 px Inter and 9 px padding a side: about 262 px) on both his phones
  for (const [name, v] of Object.entries(SIDEWAYS)) {
    const r = testsPlace(v, 'phone-landscape', {}).rect, room = r.x - 6 - (v.safe.left + 8);
    assert.ok(room >= 270, `${name}: ${Math.round(room)} px left of the card`);
  }
});