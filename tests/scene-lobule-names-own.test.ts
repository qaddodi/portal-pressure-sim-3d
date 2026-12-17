// The Lobule's vein, venule and sinusoid names stand nearer their own dot than another of the three's (owner, 17 Dec 2026, Sites Fig. 10: "Portal venule is NOT in the center and central vein is not in the
// portal triad"). The layer's solver put the venule's name at the bottom of the hexagon under the vein's, each nearer the other's dot. Solver item field `own` (solver.ts), set on these three by
// captions.ts. Run on the rest shot of a Mac, an iPad and the phones, the layer's own numbers as scene-lobule-captions-anchors.test.ts runs them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { buildLobuleCaptions } from '../src/scene/lobule/captions.ts';
import { boxOf, solve } from '../src/scene/labels/solver.ts';
import { boxGap } from '../src/scene/labels/geometry.ts';

const net = buildLobule();
const ROOMS = [{ w: 1280, h: 800, name: 'Mac' }, { w: 1440, h: 900, name: 'Mac wide' }, { w: 820, h: 1180, name: 'iPad portrait' }, { w: 390, h: 844, name: 'iPhone portrait' }, { w: 440, h: 956, name: 'iPhone 18 Pro Max' }, { w: 844, h: 390, name: 'iPhone landscape' }];
const OWN = ['triad', 'cv', 'sin'];

function run(w: number, h: number, zones: boolean) {
  const view = { x0: 0, y0: 56, x1: w, y1: h }, free = { x0: 12, y0: 64, x1: w - 12, y1: h - 76 };
  const pxR = Math.min((free.x1 - free.x0) * 0.86 / 1.732, (free.y1 - free.y0) * 0.9 / 1.732), cx = (free.x0 + free.x1) / 2, cy = (free.y0 + free.y1) / 2;
  const proj = (x: number, y: number): [number, number] => [cx + x * pxR, cy + y * pxR];
  const blockers = [{ x0: w / 2 - 170, y0: h - 70, x1: w / 2 + 170, y1: h }];
  const inView = (x: number, y: number) => x > 64 && x < w - 64 && y > 120 && y < h - 64 && !blockers.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
  const c = buildLobuleCaptions({ proj, vp: { w, h }, measure: (t: string) => t.length * 6.2, net, layers: { zones, lymph: true }, inView });
  const out = solve({ items: c.items, view, blockers, lines: c.lines, keep: c.keep });
  return { c, out };
}

for (const room of ROOMS) for (const zones of [false, true]) {
  test(`${room.name}${zones ? ', zones' : ''}: the venule's, vein's and sinusoid's names each stand nearer their own dot than another of the three's`, () => {
    const { c, out } = run(room.w, room.h, zones);
    const own = c.items.filter((i) => OWN.includes(i.id));
    assert.ok(own.every((i) => i.own), 'the three are flagged');
    for (const it of own) {
      const p = out.placed.find((q) => q.id === it.id);
      if (!p) continue;
      const box = boxOf(p, it.ax, it.ay), mine = boxGap(box, it.ax, it.ay);
      for (const o of own) if (o !== it && out.placed.some((q) => q.id === o.id)) {
        assert.ok(boxGap(box, o.ax, o.ay) >= mine - 1e-6, `${it.id} stands ${mine.toFixed(0)} px from its dot and ${boxGap(box, o.ax, o.ay).toFixed(0)} px from ${o.id}'s`);
      }
    }
  });
}
