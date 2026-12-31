// B11 (capture 0bc14020, iPhone): the Tests sheet's last line, "re-evaluate in 12 months (Baveno VIII 1.16, 1.17)", was cut off at the card's foot while a case played. The sheet itself stood right
// (one gap over the case bar); what ran out was its content: the phone rule held the FibroScan map at 180 px, and a Half sheet (a screen share, not 520 px) left the stiffness bar's
// words less than that. The rule pinned here: over every phone and upright iPad, in every case phase, (1) the sheet rests one gap over the dock as the bar makes it, whatever is up, and (2) the
// words that stand under the map fit in the Half sheet with the map still at least FIBRO_MAP_MIN, because the map is the part that gives way, never the words, and (3) on a short phone, where the share of the
// screen cannot hold the pane, Half grows to hold it (never to within FULL_CLEAR of Full) and only if it still cannot, the pane's note steps aside (pane-need.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { M, FIBRO_MAP_MIN } from '../src/ui/shell/metrics.ts';
import { sheetFoot, dockHeight, dockInset, layoutVars } from '../src/ui/shell/room.ts';
import { CASE_BAR_THUMB_H, caseBarUp } from '../src/ui/case/room.ts';
import { useCase, CASE_OFF } from '../src/ui/case/store.ts';
import { testsPlace, HEAD_H, FULL_CLEAR, wantCap } from '../src/ui/tests/place.ts';
import { AROUND, CHART_MIN, NEEDS, paneNeed, resolveNeed, stiffWordsH, fibroLineH, fitPlace } from '../src/ui/tests/pane-need.ts';
import { SIDE_MAX_H } from '../src/ui/tests/place.ts';
import { PANES, PANE_ORDER, type PaneId } from '../src/ui/tests/panes.ts';
import type { CasePhase } from '../src/ui/case/types.ts';

const SCREENS = [
  { vp: { w: 375, h: 667, safe: { top: 20, right: 0, bottom: 0, left: 0 } }, d: 'phone-portrait' as const },
  { vp: { w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, d: 'phone-portrait' as const },
  { vp: { w: 390, h: 844, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, d: 'phone-portrait' as const },
  { vp: { w: 393, h: 852, safe: { top: 59, right: 0, bottom: 34, left: 0 } }, d: 'phone-portrait' as const },
  { vp: { w: 430, h: 932, safe: { top: 59, right: 0, bottom: 34, left: 0 } }, d: 'phone-portrait' as const },
  // the phones the app is designed for (owner, 2 Dec): iPhone 18 Pro and Pro Max, where no pane scrolls but Ascites at Half with a case's bar up (the head)
  { vp: { w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, d: 'phone-portrait' as const },
  { vp: { w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, d: 'phone-portrait' as const },
  { vp: { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } }, d: 'tablet-portrait' as const },
];
const PHASES: CasePhase[] = ['off', 'stop', 'travel', 'left'];
const inPhase = (phase: CasePhase) => useCase.setState({ ...CASE_OFF, phase });

test('every phase of a case: the Tests sheet rests one gap over the dock, the bar included, at every stop of the sheet', () => {
  for (const phase of PHASES) {
    inPhase(phase);
    for (const { vp, d } of SCREENS) {
      const up = caseBarUp(phase), bar = CASE_BAR_THUMB_H;
      const dock = vp.safe.bottom + dockInset(d) + dockHeight(d);
      assert.equal(dockHeight(d), M.phoneTimelineH + M.phoneTabsPadTop + M.phoneTabH + M.phoneTabsPadBottom + (up ? bar - M.phoneTimelineH : 0), `${phase}: the dock is as tall as the bar makes it`);
      for (const sheetSize of [0, 1, 2] as const) {
        const p = testsPlace(vp, d, { sheetSize });
        assert.equal(vp.h - (p.rect.y + p.rect.h), dock + M.sheetGap, `${phase} ${vp.w}x${vp.h} size ${sheetSize}: the sheet's foot is the bar's top plus one gap`);
        assert.ok(p.rect.y >= vp.safe.top, 'and its top stays on the screen');
      }
      assert.equal(layoutVars(vp, d)['--nb-occ'], `${vp.safe.bottom + sheetFoot(d)}px`, 'the cards that rest on the dock read the same sum');
    }
  }
  inPhase('off');
});

const ORGANS = ['liver', 'spleen'] as const;
const around = AROUND.pad + AROUND.switch + AROUND.paneGap + AROUND.viewGap + AROUND.barMargin;

test('no pane\'s content clips at the Half stop: the map keeps its floor over the words, in free play and in every phase of a case, on a short phone and a tall one', () => {
  for (const phase of PHASES) {
    inPhase(phase);
    for (const { vp, d } of SCREENS) for (const organ of ORGANS) {
      const { place, noteAside, scrollMin } = fitPlace(vp, d, { sheetSize: 0 }, 'fibroscan', organ);
      const words = stiffWordsH(vp.w, vp.h, organ, false) + (noteAside ? 0 : fibroLineH(vp.w, organ));
      const left = place.rect.h - HEAD_H - around - words;
      const tag = `${phase} ${vp.w}x${vp.h} ${organ} (Half ${place.rect.h}, note ${noteAside ? 'aside' : 'shown'})`;
      // (or, where even its least cannot fit the sheet's one Half, the pane keeps its least and scrolls in the card: the 375x667 in a case)
      assert.ok(left >= FIBRO_MAP_MIN || scrollMin > 0, `${tag}: the map would have ${Math.round(left)} px, under ${FIBRO_MAP_MIN}: the words would run out of the card`);
      assert.ok(place.stops![0] <= place.stops![1] - FULL_CLEAR || place.stops![0] === testsPlace(vp, d, { sheetSize: 0 }).stops![0], `${tag}: Half stays under Full`);
      assert.equal(vp.h - (place.rect.y + place.rect.h), vp.safe.bottom + sheetFoot(d), `${tag}: the foot is unchanged by the growth`);
    }
  }
  inPhase('off');
});

test('FibroScan\'s line (the bar\'s note, docs/approved/instrument-layout.md, Mohammad 3 Dec 2026) steps aside only where Half, grown as far as it may, still cannot hold the pane with it; a tall phone keeps it', () => {
  inPhase('off');
  const tall = SCREENS.find((s) => s.vp.h === 844 && s.vp.safe.top === 47)!, short = SCREENS[0]!;
  assert.equal(fitPlace(tall.vp, tall.d, { sheetSize: 0 }, 'fibroscan', 'liver').noteAside, false, 'the 390x844 holds the pane with its line');
  for (const { vp, d } of SCREENS) {
    const base = testsPlace(vp, d, { sheetSize: 0 });
    const r = resolveNeed('fibroscan', { w: vp.w, h: vp.h, organ: 'liver' }, base.stops![0], base.stops![1], HEAD_H);
    // (the line steps aside before Half comes within WANT_CLEAR of Full: bug hunt S2, 4 Dec 2026)
    const cap = wantCap(base.stops![0], base.stops![1]);
    assert.equal(r.noteAside, HEAD_H + paneNeed('fibroscan', { w: vp.w, h: vp.h, organ: 'liver', note: true }) > cap, `${vp.w}x${vp.h}: aside exactly when the line does not fit under the want cap`);
    // (IR keeps its line too, the wedge step's sentence, and sets it aside where there is no room for it: tests/instrument-own-sheet.test.ts)
    // (and Ascites its rows' small lines, after its rows have tightened: tests/abdomen-own-look.test.ts; Kidney its line and its doses the same way, kidney/kidney.css data-fit)
    for (const pane of PANE_ORDER.filter((p) => p !== 'hvpg' && p !== 'fibroscan' && p !== 'abdomen' && p !== 'kidney' && p !== 'graft')) assert.equal(fitPlace(vp, d, { sheetSize: 0 }, pane, 'liver').noteAside, false, `${pane} ${vp.w}x${vp.h}: no line steps aside`);
  }
  const s = fitPlace(short.vp, short.d, { sheetSize: 0 }, 'fibroscan', 'liver');
  assert.ok(s.place.rect.h > testsPlace(short.vp, short.d, { sheetSize: 0 }).rect.h, 'the 375x667 Half grew to hold the pane');
});

test('FibroScan fits with its line and no scroll at Full on an iPhone 18 Pro (581) and a Pro Max (663), and on a Mac\'s side card (760), in every phase of a case', () => {
  for (const phase of PHASES) {
    inPhase(phase);
    for (const [w, h] of [[402, 874], [440, 956]] as const) for (const organ of ORGANS) {
      const vp = { w, h, safe: { top: 62, right: 0, bottom: 34, left: 0 } };
      const full = fitPlace(vp, 'phone-portrait', { sheetSize: 1 }, 'fibroscan', organ);
      assert.equal(full.scrollMin, 0, `${phase} ${w}x${h} ${organ}: no scroll`);
      assert.equal(full.noteAside, false, `${phase} ${w}x${h} ${organ}: the line stays`);
      assert.ok(HEAD_H + paneNeed('fibroscan', { w, h, organ, note: true }) <= full.place.rect.h, `${phase} ${w}x${h} ${organ}: the pane with its line in ${full.place.rect.h}`);
    }
  }
  inPhase('off');
  for (const organ of ORGANS) assert.ok(HEAD_H + paneNeed('fibroscan', { w: 500, h: 900, organ, note: true }) <= SIDE_MAX_H, `Mac: the pane with its line in the ${SIDE_MAX_H} px card (${organ})`);
});

test('every Tests pane declares how it meets the sheet\'s height: a minimum, or that it scrolls', () => {
  inPhase('off');
  const ids = Object.keys(PANES).sort();
  assert.deepEqual(Object.keys(NEEDS).sort(), ids, 'a pane with no entry in NEEDS (pane-need.ts) has no declared minimum');
  assert.deepEqual([...PANE_ORDER].sort(), ids, 'and the order of the tabs names the same panes');
  for (const id of ids as PaneId[]) {
    const n = NEEDS[id];
    if (n.kind === 'scrolls') { assert.ok(n.why.length > 10, `${id} says why it scrolls`); assert.equal(paneNeed(id, { w: 390, h: 844, organ: 'liver', note: true }), 0); continue; }
    const least = paneNeed(id, { w: 390, h: 844, organ: 'liver', note: false, tight: true });
    assert.ok(least > AROUND.pad + CHART_MIN - 1, `${id}: a picture at its floor and its padding at the least (${least})`);
    const tall = testsPlace({ w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, 'phone-portrait', { sheetSize: 0 }), cap = Math.max(tall.stops![0], tall.stops![1] - FULL_CLEAR);
    assert.ok(least + HEAD_H <= cap, `${id}: ${least + HEAD_H} px with its head is more than a 390x844 phone\'s Half can give, grown to its cap (${cap})`);
  }
});

// (the places the least cannot be given in the sheet: a 375x667 phone while a case plays, whose Full is 402 px with the bar up; Half may not stand within 24 px of it. Those panes keep their least and scroll:
//  the scope's head, screen, figures and action at its 100 px disc since the one instrument layout, 3 Dec.)
// (Ascites since the one instrument layout, 3 Dec 2026: four settings rows and Drain under the belly, 525 px with its head at the belly's floor; where Half's cap is under it the rows tighten (495)
//  and then their small lines step aside (482), so the 390 and 393 px phones hold it at Half and Full while a case's bar is up. Only the 375x667 keeps that least and scrolls, at every phase,
//  tests/abdomen-own-look.test.ts. Since Mohammad's ruling of 3 Dec 2026 (the gauge returns, the belly bigger) the steps are taken to keep the belly at its size beside the dial first, and Half
//  grows to hold it as far as its cap allows: the belly gives way only after them.)
// (IR, in the one instrument layout (docs/approved/instrument-layout.md), needs 507 px with its head: it scrolls on a 375x667 phone, and on the older 390 and 393 px phones while a case
//  plays (Full 518 and 514); the iPhone 18 Pro and Pro Max, the phones it is built for, hold it in every phase.)
// (Kidney since Mohammad's round 14 picks (7 Dec 2026, the Sodium picture and the EMR flowsheet): 506 px with its head; it scrolls on the older 390 px phone while a case plays,
//  as IR does; the iPhone 18 Pro and Pro Max hold it in every phase, upright and sideways.)
const SCROLLS: Record<string, string[]> = {
  // (the sheet's one Half: WANT_CLEAR under Full, lifted by a pane's least toward FULL_CLEAR under it, so only where even that cannot hold a pane does it scroll: his picks 4 Dec 2026)
  // (10 Dec 2026: Ascites' head, Abdomen | Fluid balance, costs the pane 50 px, so with a case's bar up it scrolls at Half on the 390 and 393 px phones and on the 18 Pro (Half 509, its least 532); it holds at Full)
  'off 375x667/20': ['hvpg', 'abdomen', 'kidney', 'graft'], 'stop 375x667/20': ['hvpg', 'endoscopy', 'abdomen', 'kidney', 'graft'],
  'stop 390x844/47': ['hvpg', 'abdomen', 'kidney', 'graft'], 'stop 393x852/59': ['hvpg', 'abdomen', 'kidney', 'graft'],
  'stop 402x874/62': ['abdomen'], 'travel 402x874/62': ['abdomen'],
  'travel 375x667/20': ['hvpg', 'endoscopy', 'abdomen', 'kidney', 'graft'], 'travel 390x844/47': ['hvpg', 'abdomen', 'kidney', 'graft'],
  'travel 393x852/59': ['hvpg', 'abdomen', 'kidney', 'graft'],
  'left 375x667/20': ['hvpg', 'abdomen', 'kidney', 'graft'],
};

test('no pane clips at the Half stop: it fits, or it keeps its least and scrolls in the card; Half is grown to the minimum within the cap', () => {
  for (const phase of PHASES) {
    inPhase(phase);
    for (const { vp, d } of SCREENS) {
      const scrolls: string[] = [];
      for (const pane of PANE_ORDER) {
        const { place, noteAside, tight, scrollMin } = fitPlace(vp, d, { sheetSize: 0 }, pane, 'liver');
        const base = testsPlace(vp, d, { sheetSize: 0 }), cap = Math.max(base.stops![0], base.stops![1] - FULL_CLEAR);
        const need = HEAD_H + paneNeed(pane, { w: vp.w, h: vp.h, organ: 'liver', note: !noteAside, tight }), tag = `${pane} ${phase} ${vp.w}x${vp.h}`;
        // (one Half for the sheet, whatever pane is open: the tallest any pane asks for either organ, its least or its picture's want, within the cap: his pick, 4 Dec 2026, bug hunt S3)
        const one = Math.max(...PANE_ORDER.flatMap((p) => (['liver', 'spleen'] as const).map((organ) => resolveNeed(p, { w: vp.w, h: vp.h, organ }, base.stops![0], base.stops![1], HEAD_H).needH)));
        assert.equal(place.rect.h, Math.min(Math.max(base.stops![0], one), cap), `${tag}: Half is the share, grown to the tallest pane's, within the cap`);
        assert.ok(place.rect.h <= place.stops![1] - FULL_CLEAR || place.rect.h === base.stops![0], `${tag}: Half stays under Full`);
        // the rule: a pane either fits (nothing to scroll) or says how tall it keeps (--pane-min, the pane scrolls in the card); never neither
        const fits = place.rect.h >= need;
        assert.ok(fits ? scrollMin === 0 : scrollMin > 0, `${tag}: ${fits ? 'fits, so no scroll' : `needs ${need} in ${place.rect.h}: it must keep its least and scroll`}`);
        if (!fits) { scrolls.push(pane); assert.equal(scrollMin, need - HEAD_H - AROUND.pad, `${tag}: it keeps its body less the card's padding`); }
      }
      const known = SCROLLS[`${phase} ${vp.w}x${vp.h}/${vp.safe.top}`] ?? [];
      assert.deepEqual(scrolls, known, `${phase} ${vp.w}x${vp.h}: the panes that scroll`);
    }
  }
  inPhase('off');
});

test('Peek and a side card ask nothing of the pane: no scroll is published for them', () => {
  inPhase('stop');
  const { vp, d } = SCREENS[0]!;
  assert.equal(fitPlace(vp, d, { sheetSize: 2 }, 'abdomen', 'liver').scrollMin, 0, 'Peek hides the pane');
  assert.equal(fitPlace({ w: 1280, h: 800, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, 'desktop', {}, 'abdomen', 'liver').scrollMin, 0, 'a side card is sized by the pane');
  inPhase('off');
});

test('the map\'s least is the one number: it was held at 180, which no share-of-the-screen Half leaves once the three-line note is up', () => {
  assert.ok(FIBRO_MAP_MIN < 180 && FIBRO_MAP_MIN >= 100, 'the map still reads');
  const { vp, d } = SCREENS[1]!;
  const half = testsPlace(vp, d, { sheetSize: 0 }).rect.h;
  const left = half - HEAD_H - around - stiffWordsH(vp.w, vp.h, 'liver', true);
  assert.ok(left < 180, `with 180 px the iPhone's Half sheet (${Math.round(left)} px left) is the bug`);
  assert.equal(layoutVars(vp, d)['--fibro-map-min'], `${FIBRO_MAP_MIN}px`, 'the stylesheet reads the same number');
});
