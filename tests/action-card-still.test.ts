// The tap-anything card (the liver card, a vessel's card, any part's) never moves the figure (owner, 1 Dec: "don't let the card like liver card or vessel card move/pan the
// view"). The cause was the one room channel: the card published its box as a left panel (surface/wire.ts usePanelShell) and panelFree moved the figure's room right of it on
// a wide screen, and on a phone or an upright iPad its sheet height (action/action-room.ts) was taken off the room's foot, so the figure panned up. Now the card is a still
// panel (surface/kinds.ts takesRoom): its box is still published, for the names and the floating controls, but the camera's room is the same with it up as without it, on
// every screen, with or without pinned cards, beside any right-hand panel and under a case's cut.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { deviceClass, type Viewport } from '../src/ui/layout/device.ts';
import { panelPlace, placedBox, rightBeside } from '../src/ui/surface/panel-place.ts';
import { figureRoom, liveFigureRoom, publishPanel, usePanelRoom, type PanelBox } from '../src/ui/surface/room.ts';
import { takesRoom, SURFACES, type PanelId } from '../src/ui/surface/kinds.ts';
import { surfaceModeOf } from '../src/ui/surface/mode.ts';
import { useActionRoom } from '../src/ui/action/action-room.ts';
import { freeRoom, layoutClass } from '../src/ui/shell/room.ts';

const vpOf = (w: number, h: number): Viewport => ({ w, h, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
const SCREENS = [[1440, 900], [1920, 1080], [1366, 1024], [1280, 800], [1180, 820], [820, 1180], [1024, 1366], [844, 390], [932, 430], [390, 844], [430, 932], [375, 667]] as const;
const CARD_HEIGHTS = [120, 300, 480, 900];

test('the action card is the one still panel: it takes no room; every other panel still does', () => {
  assert.equal(takesRoom('action'), false);
  for (const id of Object.keys(SURFACES) as (keyof typeof SURFACES)[]) if (id !== 'action') assert.equal(takesRoom(id), SURFACES[id].kind === 'panel', id);
});

for (const [w, h] of SCREENS) {
  const vp = vpOf(w, h), d = deviceClass(w, h), mode = surfaceModeOf(w, h), room = freeRoom(vp, layoutClass(false));
  test(`${w} x ${h} (${mode}): the camera's room is the same with the liver or a vessel's card up as without it`, () => {
    // a floating card (a Mac, an iPad on its side, a phone on its side): its box, beside the pinned cards or not, at any height, alone or with a right panel or a case cut
    if (mode === 'float') {
      for (const pinned of [0, 1, 2]) for (const ch of CARD_HEIGHTS) {
        const place = panelPlace('action', vp, d, { leftAt: rightBeside(vp, d, pinned), right: pinned > 0 });
        const card: PanelBox = { rect: placedBox(place, ch), side: pinned > 0 && d === 'desktop' ? 'right' : 'left', still: !takesRoom('action') };
        const right: PanelBox = { rect: placedBox(panelPlace('history', vp, d), 480), side: 'right' };
        assert.deepEqual(figureRoom(room, [card]), figureRoom(room, []), `pinned ${pinned}, card ${ch} px`);
        assert.deepEqual(figureRoom(room, [right, card]), figureRoom(room, [right]), `beside History, pinned ${pinned}, card ${ch} px`);
        for (const cut of [{ kind: 'left', x: 412 }, { kind: 'foot', y: Math.round(h * 0.7) }] as const) assert.deepEqual(figureRoom(room, [card], cut), figureRoom(room, [], cut), `under a case cut ${cut.kind}`);
      }
    }
    // the live room, as the camera and every Tests cut read it: the card's box on the channel and its sheet height in the action room change nothing
    usePanelRoom.setState({ boxes: {} }); useActionRoom.getState().set(0);
    const before = liveFigureRoom(room);
    for (const ch of CARD_HEIGHTS) {
      useActionRoom.getState().set(ch, true);
      if (mode === 'float') publishPanel('action' as PanelId, { rect: placedBox(panelPlace('action', vp, d), ch), side: 'left', still: true });
      assert.deepEqual(liveFigureRoom(room), before, `card ${ch} px up`);
    }
    publishPanel('action', null); useActionRoom.getState().set(0);
  });
}

test('the shell publishes the action card as still and the camera reads no card height', () => {
  const wire = readFileSync('src/ui/surface/wire.ts', 'utf8'), shell = readFileSync('src/ui/shell/Shell.tsx', 'utf8'), room = readFileSync('src/ui/surface/room.ts', 'utf8');
  assert.match(wire, /takesRoom\(id\) \? \{\} : \{ still: true \}/);
  assert.match(shell, /figureRoom\(base, boxesOf\(panels\), caseCut\)/);
  assert.doesNotMatch(room, /roomAbove|useActionRoom\.getState/, 'the figure\'s room takes nothing for the action card');
});
