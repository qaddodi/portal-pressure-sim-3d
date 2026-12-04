// UI review 4 Dec, B-07 (decided under the overnight rule): the Lobule's names were solved with no cost for a leader drawn across the vessels, so on a sideways phone the Sinusoids' leader crossed
// six sinusoids and the Central vein's three. "Leaders never cross vessels" holds in the Lobule too, with a capped count: a clear route wins, and where the dense net leaves none a leader may cross
// up to the cap rather than its name being dropped. Judged at the Lobule's rest frames on the phones, a sideways phone, an iPad and a Mac, with and without the hint pill and the Zones layer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { LOBULE_LEADERS, buildLobuleCaptions } from '../src/scene/lobule/captions.ts';
import { boxOf, solve } from '../src/scene/labels/solver.ts';
import { nearestOn, segsCross } from '../src/scene/labels/geometry.ts';
import { SIZES, frame } from './lobule-frame.ts';

const net = buildLobule();
const measure = (t: string) => t.length * 6.8;

function run(s: (typeof SIZES)[number], pill: boolean, zones: boolean, leaders: boolean) {
  const f = frame(s), blockers = pill ? f.blockers : [];
  const inView = (x: number, y: number) => x > f.view.x0 + 64 && x < f.view.x1 - 64 && y > f.view.y0 + 64 && y < f.view.y1 - 64;
  const c = buildLobuleCaptions({ proj: f.proj, vp: { w: s.w, h: s.h }, measure, net, layers: { zones, lymph: true }, inView });
  const out = solve({ items: c.items, view: f.view, blockers, lines: c.lines, keep: c.keep, ...(leaders ? LOBULE_LEADERS : {}) });
  const cross = new Map<string, number>();
  for (const p of out.placed) {
    if (!p.leader) continue;
    const it = c.items.find((i) => i.id === p.id)!, [px, py] = nearestOn(boxOf(p, it.ax, it.ay), it.ax, it.ay), len = Math.hypot(px - it.ax, py - it.ay);
    if (len < 1) continue;
    const k = Math.min(1, ((it.vw ?? 0) + 4) / len), from: [number, number, number, number] = [it.ax + (px - it.ax) * k, it.ay + (py - it.ay) * k, px, py];
    const n = c.lines.filter((l) => segsCross(from, l)).length;
    if (n) cross.set(p.id, n);
  }
  const names = out.placed.filter((p) => !p.id.startsWith('z:')).length;
  return { cross, names, total: [...cross.values()].reduce((a, b) => a + b, 0) };
}

for (const s of SIZES) for (const pill of [true, false]) for (const zones of [false, true]) {
  test(`${s.name}${pill ? ', hint pill up' : ''}${zones ? ', Zones layer' : ''}: no leader crosses more than ${LOBULE_LEADERS.leaderLineCap} vessel lines, and no more than before`, () => {
    const now = run(s, pill, zones, true), was = run(s, pill, zones, false);
    for (const [id, n] of now.cross) assert.ok(n <= LOBULE_LEADERS.leaderLineCap, `${id}'s leader crosses ${n} lines`);
    assert.ok(now.total <= was.total, `${now.total} crossings, ${was.total} with no rule`);
    // (upright screens keep every name they had; the sideways phone, a 150 px band, may trade a small name for leaders that do not cross, as scene-lobule-labels-clear allows)
    if (!(s.w >= 800 && s.h < 500)) assert.equal(now.names, was.names, 'no name is lost to the rule');
  });
}
