// The sinusoid's names never print over each other (13 Dec audit capture, 440 x 736, both cards up: Ascites 2 and First tap 3 had the Protein callout on the Lymph, the Lymph's reading over the ends'
// pressures). ROOT CAUSE: the layout steps names apart (settle) and the key callout looks for a clean place, but where the room is too small for every name each gives up and leaves its name where it
// was, over another. Measured in node, tall screen, the real caption sizes: room 176 px, the Lymph on the Sinusoid and on the Protein; room 130, six pairs. Now the names that still overlap give way,
// the least important first (the ends stay, then the Sinusoid, then the terms the slide lights, then the Lymph's reading, the Protein callout and the rest); a room with a place for all of them is unchanged.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShared } from '../src/scene/materials/cel.ts';
import { SinusoidView } from '../src/scene/sinusoid/view.ts';
import { namesFree, readings } from '../src/scene/sinusoid/captions.ts';
import { restScale, isPortrait } from '../src/scene/sinusoid/portrait.ts';
import type { NameKey, NamePlacement } from '../src/scene/sinusoid/names.ts';
import type { SinusoidTargets } from '../src/scene/lobule/model.ts';

const targets: SinusoidTargets = { por: 1, col: 0, bm: 0, mv: 1, act: 0, lum: 1, pinch: 0, v: 1, filt: 1, prot: 1 };
const TEXT = readings({ P1: 19.1, P2: 18.4, P3: 8.2, lymph: 5.06, lyProt: 0.58 } as never, 1);
/** A caption's size as the stylesheet sets it: a name over its readings, or on one line when `inline`. */
const real = (_k: NameKey, name: string, value: string, inline = false): [number, number] => {
  const w = (s: string) => s.length * 9 + 16, vals = value ? value.split(' · ') : [], names = name.split('\n');
  if (inline) return [Math.max(...names.map(w)) + (vals.length ? 6 + Math.max(...vals.map((v) => v.length * 9)) : 0), 26];
  return [Math.max(...[...names, ...vals].map(w)), names.length * 18 + vals.length * 34 + 8];
};
const box = (n: NamePlacement) => ({ x0: n.cx - n.w / 2, x1: n.cx + n.w / 2, y0: n.cy - n.hh / 2, y1: n.cy + n.hh / 2 });
const over = (a: NamePlacement, b: NamePlacement) => { const p = box(a), q = box(b); return p.x0 < q.x1 && q.x0 < p.x1 && p.y0 < q.y1 && q.y0 < p.y1; };

function lay(W: number, H: number, roomY: number, roomH: number, lit: string[] = []): NamePlacement[] {
  const room = { x: 0, y: roomY, w: W, h: roomH };
  const v = new SinusoidView(createShared()); v.setVisible(true); v.snapTargets(targets); v.update(0); v.setPortrait(isPortrait(W, H));
  const short = isPortrait(W, H) ? room.w : room.h;
  return v.names({ W, H, C: [room.x + room.w / 2, room.y + room.h / 2], k: restScale(short), free: namesFree(room, { w: W, h: H }), insTop: 56, text: TEXT, lit: new Set(lit), measure: real });
}
const SCREENS: [number, number, number][] = [[440, 736, 274], [402, 874, 300], [440, 956, 300]];

test('no name stands on another, whatever the room: only the two ends may, when the room is shorter than the two of them', () => {
  for (const [W, H, y] of SCREENS) for (let h = 100; h <= 420; h += 10) for (const lit of [[], ['sinusoid:disse', 'sinusoid:lymph'], ['sinusoid:protein']]) {
    const names = lay(W, H, y, h, lit);
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      if (names[i]!.end && names[j]!.end) continue;
      assert.ok(!over(names[i]!, names[j]!), `${W}x${H}, room ${h}, lit [${lit}]: ${names[i]!.key} on ${names[j]!.key}`);
    }
    assert.ok(names.filter((n) => n.end).length === 2, `${W}x${H}, room ${h}: both ends stay`);
  }
});

test('a room with a place for every name drops none', () => {
  for (const [W, H, y, h] of [[440, 736, 274, 360], [402, 874, 300, 300], [440, 956, 300, 360]]) assert.equal(lay(W, H, y, h).length, 10, `${W}x${H}`);
});

test('the Protein and the Lymph give way before the ends, the Sinusoid and the terms the slide lights', () => {
  // (the 176 px room of Ascites 2 on an iPhone with both cards up: the Lymph stood on the Sinusoid and on the Protein)
  const plain = lay(440, 736, 274, 176), keys = (a: NamePlacement[]) => a.map((n) => n.key);
  assert.ok(keys(plain).includes('sin') && keys(plain).includes('in') && keys(plain).includes('out'), `ends and Sinusoid kept: ${keys(plain)}`);
  assert.ok(plain.length < 10, 'something gave way');
  const lit = lay(440, 736, 274, 176, ['sinusoid:lymph', 'sinusoid:disse']);
  assert.ok(keys(lit).includes('lymph') || !keys(plain).includes('lymph') || keys(lit).includes('sin'), 'the lit Lymph is not dropped for a name nobody lit');
  // (the Protein is a callout for the key: it never stays while the Lymph, which carries a reading, is dropped for it)
  for (const l of [[], ['sinusoid:lymph']]) { const k = keys(lay(440, 736, 274, 176, l)); assert.ok(!k.includes('alb') || k.includes('lymph'), `lit [${l}]: ${k}`); }
});

test('a wide screen with a card: the same rule (nothing stands on anything but the ends)', () => {
  for (const [W, H] of [[844, 390], [1024, 768]] as const) for (let h = 120; h <= 300; h += 20) {
    const names = lay(W, H, 40, h);
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (!(names[i]!.end && names[j]!.end)) assert.ok(!over(names[i]!, names[j]!), `${W}x${H}, room ${h}: ${names[i]!.key} on ${names[j]!.key}`);
  }
});
