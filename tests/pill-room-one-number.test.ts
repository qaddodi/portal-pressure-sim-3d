// The room a stacked words card keeps in its foot for the pill is ONE number, the planner's (plan.ts pillRoom, written as --pill-room by slide-scale.ts): the stylesheet kept its own
// "pad + 50" while the planner placed the pill 14 + 44 up, and an upright iPad's pill stood 13 and 12 in (4 Dec UI review, L-02). A data card (the ladder, a summary table) has no pill in
// it and keeps no foot (L-15: a table card shown beside a beat's words got the words card's 62 px foot).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { barOf, pillRoom, PILL_CORNER, PILL_WORDS_GAP, credRow, footReserve } from '../src/ui/layout/plan.ts';
import { slideVars } from '../src/ui/layout/slide-scale.ts';
import { layoutOf } from '../src/ui/layout/card-rules.ts';
import { parseCss } from './css-parse.ts';
import { SCREENS, PHONES } from './key-dock-helpers.ts';

test('the pill stands in the words card\'s foot room, the same number on every phone and upright iPad, with one corner inset', () => {
  let n = 0;
  for (const [name, vp] of Object.entries({ ...SCREENS, ...PHONES })) {
    const l = layoutOf(vp.w, vp.h);
    if (l !== 'stack' && l !== 'tab') continue;
    n++;
    const b = barOf(vp).rect, cardBottom = vp.h - footReserve(vp), above = cardBottom - credRow(vp);
    assert.equal(above - b.y, pillRoom() - PILL_WORDS_GAP, `${name}: the pill's top is the room's top less the gap`);
    assert.equal(above - (b.y + b.h), PILL_CORNER, `${name}: one corner inset below`);
    assert.equal((slideVars(vp.w, vp.h) as Record<string, string>)['--pill-room'], `${pillRoom()}px`, `${name}: the stylesheet's number is the planner's`);
  }
  assert.ok(n >= 3, `only ${n} stacked screens`);
});

test('the stylesheet reserves the foot from --pill-room alone, and never on a data card', () => {
  const rules = parseCss('src/ui/deck-ui.css', readFileSync('src/ui/deck-ui.css', 'utf8'));
  const foot = rules.filter((r) => r.decls.some((d) => d.prop === 'padding-bottom' && d.value.includes('--pill-room')));
  assert.ok(foot.length >= 2, 'the plain and the credit-row foot');
  for (const r of foot) for (const card of ['[data-card="ladder"]', '[data-card="table"]']) assert.ok(r.sel.includes(`:not(`) && r.sel.includes(card), `${r.sel}: leaves ${card} out`);
  for (const r of rules) for (const d of r.decls) if (d.prop === 'padding-bottom') assert.ok(!d.value.includes('50px'), `${r.sel}: a second number for the pill's room`);
});

test('a sideways phone: the pill is centred on the figure\'s room, and the lens key standing on it is one keep-out box with it (L-11, L-03)', async () => {
  const { planLayout, sideBox } = await import('../src/ui/layout/plan.ts');
  const { dockKey } = await import('../src/scene/labels/key-dock.ts');
  const { isSideways } = await import('../src/ui/layout/card-rules.ts');
  const needs = [{ id: 'teach' as const, slot: 'words' as const, h: 200 }, { id: 'ladder' as const, slot: 'data' as const, h: 160 }];
  let n = 0;
  for (const [name, vp] of Object.entries({ ...SCREENS, ...PHONES })) {
    if (!isSideways(vp.w, vp.h)) continue;
    n++;
    const p = planLayout(vp, needs), col = p.cards[0]!.rect;
    // (the figure's room: planLayout's free room starts GAP past the card column, and the pill's centre is that room's middle)
    assert.ok(Math.abs(p.bar.rect.x + p.bar.rect.w / 2 - (col.x + col.w + 16 + sideBox(vp).right) / 2) <= 0.5, `${name}: the pill centred on the figure's room`);
    assert.deepEqual(p.pillKey, p.bar.rect, `${name}: no key, the pill alone`);
    const size = { w: 120, h: 40 }, k = dockKey({ vp, size }).box, q = planLayout(vp, needs, 'words', 0, false, undefined, 0, size).pillKey;
    for (const [x, y] of [[k.x0, k.y0], [k.x1, k.y0], [k.x0, k.y1], [k.x1, k.y1]] as const) {
      assert.ok(x >= q.x - 0.5 && x <= q.x + q.w + 0.5 && y >= q.y - 0.5 && y <= q.y + q.h + 0.5, `${name}: the key's corner ${x},${y} is inside the keep-out ${JSON.stringify(q)}`);
    }
  }
  assert.ok(n >= 3, `only ${n} sideways phones`);
});

test('in a talk a note stands on the foot of the figure\'s free room, centred on it, over no card and not the pill, on every screen (L-04)', async () => {
  const { planLayout, noteRoom } = await import('../src/ui/layout/plan.ts');
  const needs = [{ id: 'teach' as const, slot: 'words' as const, h: 260 }, { id: 'ladder' as const, slot: 'data' as const, h: 200 }];
  const hit = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  for (const [name, vp] of Object.entries({ ...SCREENS, ...PHONES })) {
    const p = planLayout(vp, needs), n = noteRoom(p, vp), w = Math.min(440, n.w);
    // (the note's box: one sheet gap, 8 px, over its foot, two lines of body type tall)
    const y1 = vp.h - vp.safe.bottom - n.foot - 8, box = { x: n.cx - w / 2, y: y1 - 56, w, h: 56 };
    for (const c of [...p.cards.map((q) => q.rect), p.pillKey]) assert.ok(!hit(box, c), `${name}: the note ${JSON.stringify(box)} covers ${JSON.stringify(c)}`);
    const cue = { x: n.cx - 105, y: n.cy - 20, w: 210, h: 40 };   // (the "Preparing…" pill, wait-cue.ts)
    for (const c of p.cards.map((q) => q.rect)) assert.ok(!hit(cue, c), `${name}: the wait cue covers a card ${JSON.stringify(c)}`);
    assert.ok(box.y >= 0 && w > 120, `${name}: the note has its room`);
  }
});

test('words on top: a question card holding the controls (over a kept data card) starts its words under them', async () => {
  const { BAR_H, HEAD_OVER } = await import('../src/ui/layout/plan.ts');
  const rules = parseCss('src/ui/deck-ui.css', readFileSync('src/ui/deck-ui.css', 'utf8'));
  const head = rules.filter((r) => r.sel.includes('data-order="head"') && r.sel.includes('pz-over'));
  assert.equal(head.length, 1);
  const top = head[0]!.decls.find((d) => d.prop === 'padding-top')!.value;
  const step = readFileSync('src/ui/styles/tokens.css', 'utf8').match(new RegExp(`${top.slice(4, -1)}: (\\d+)px`))!;
  assert.ok(Number(step[1]) >= BAR_H - HEAD_OVER, `${top} is under the controls' ${BAR_H - HEAD_OVER} px`);
});
