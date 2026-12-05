// Mohammad, 30 Nov: "the labels still wrong especially when i zoom in they don't adjust. the labels should be unified across the app and act similar way, please fix everywhere root cause".
// Root cause (proven in tests/labels-ride.test.ts): a view's captions were placed again at rest only when a carried box left the view or met a card, and a zoom in keeps them there, so the names kept
// the places solved for the old zoom. Every caption layer now draws through one path (labels/ride.ts CaptionRide) that places the names again at every rest, each keeping its place unless a better one
// is worth STAY, and crosses each moved name over by itself. This drives that one path with the Lobule's real names and the real solver through zooms and pans, on every screen size, and checks
// after each rest: no name missing that has its dot in view, none on another, each near its dot; and on every frame: no name pops (its opacity changes by at most one frame's fade) and none slides
// (a drawn box moves only with its dot, while carried, or crosses over: the old picture fading where it stood).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { buildLobuleCaptions } from '../src/scene/lobule/captions.ts';
import { STAY, solve, type Placement } from '../src/scene/labels/solver.ts';
import { CaptionRide, type CaptionDraw, type Spot } from '../src/scene/labels/ride.ts';
import { FADE } from '../src/scene/labels/alpha.ts';
import { budgetTable } from './budgets.ts';

const net = buildLobule();
const SIZES: [string, number, number][] = [['iPhone 375', 375, 667], ['iPhone 393', 393, 852], ['iPhone landscape', 852, 393], ['iPad portrait', 820, 1180], ['iPad landscape', 1180, 820], ['Mac', 1440, 900], ['Mac capture', 2000, 1125]];
const LEAD_MAX = budgetTable(import.meta.url, 'LEAD_MAX');
/** A camera path: zoom (1 = the plate's framing) and pan (px), frame by frame, with a rest after each move. */
const MOVES: { k: number; x: number; y: number }[] = [{ k: 1.6, x: 0, y: 0 }, { k: 2.6, x: 60, y: -40 }, { k: 2.6, x: -140, y: 30 }, { k: 1.25, x: 0, y: 0 }, { k: 0.8, x: 30, y: 10 }];
const FRAME = 16;

function run(w: number, h: number) {
  const vw = { x0: 0, y0: 60, x1: w, y1: h - 80 };
  const R0 = 0.42 * Math.min(w, h), cx = w / 2, cy = h * 0.47;
  let k = 1, px = 0, py = 0, moving = false, t = 0;
  const proj = (x: number, y: number): [number, number] => [cx + px + x * R0 * k, cy + py + y * R0 * k];
  const ride = new CaptionRide();
  let lastPlaced = new Map<string, { ax: number; ay: number; p: Placement }>();
  const place = (was: ReadonlyMap<string, Placement>) => {
    const inView = (x: number, y: number) => x > vw.x0 + 64 && x < vw.x1 - 64 && y > vw.y0 + 64 && y < vw.y1 - 64;
    const c = buildLobuleCaptions({ proj, vp: { w, h }, measure: (s: string) => s.length * 6.6, net, layers: { zones: false, lymph: false }, unit: false, inView });
    const items = c.items.map((it) => { const o = was.get(it.id); return o ? { ...it, was: { form: o.form, dx: o.dx, dy: o.dy, au: o.au } } : it; });
    const out = solve({ items, view: vw, blockers: [], lines: c.lines, keep: c.keep, stay: was.size ? STAY : 0 });
    const spots = new Map<string, Spot>();
    for (const p of out.placed) { const it = c.items.find((i) => i.id === p.id)!; spots.set(p.id, { p, ax: it.ax, ay: it.ay }); }
    // (what a placement with no history stands on this picture: the names the ride must not lose)
    const fresh = solve({ items: c.items, view: vw, blockers: [], lines: c.lines, keep: c.keep }).placed.map((p) => p.id);
    return { spots, write: () => { lastPlaced = new Map([...spots].map(([id, s]) => [id, { ax: s.ax, ay: s.ay, p: s.p }])); }, fresh };
  };
  let wanted: string[] = [];
  const frames: CaptionDraw[][] = [];
  const step = () => {
    const P = (x: number, y: number) => { const q = proj(x, y); return { x: q[0], y: q[1] }; };
    const o = ride.step({
      now: (t += FRAME), dt: FRAME, on: true, moving, a: P(0, 0), b: P(1, 0), c: P(1, 1), d: P(0, 1), layout: () => `${w}x${h}`,
      place: (was) => { const r = place(was); wanted = r.fresh; return r; }, view: () => vw, walls: () => [],
    });
    frames.push(o.draws.map((d) => ({ ...d })));
    return o;
  };
  return { ride, step, frames, vw, get placed() { return lastPlaced; }, get wanted() { return wanted; }, set: (m: { k?: number; x?: number; y?: number; moving?: boolean }) => { if (m.k !== undefined) k = m.k; if (m.x !== undefined) px = m.x; if (m.y !== undefined) py = m.y; if (m.moving !== undefined) moving = m.moving; } };
}

const rest = (g: ReturnType<typeof run>) => { for (let i = 0; i < 60; i++) g.step(); };

function checkRest(g: ReturnType<typeof run>, tag: string) {
  const shown = g.frames[g.frames.length - 1]!.filter((d) => !d.ghost && d.alpha > 0.99);
  const ids = shown.map((d) => d.id);
  // nothing missing: every name a fresh placement stands on this picture stands (its dot in view, a clear spot for it)
  assert.deepEqual(g.wanted.filter((id) => !ids.includes(id)), [], `${tag}: names missing`);
  // the drawn place is the one placed on the picture as it stands now (the zoom was judged), not a carry from the old one
  for (const d of shown) {
    const p = g.placed.get(d.id)!;
    assert.ok(Math.abs(d.ax - p.ax) < 0.01 && Math.abs(d.ay - p.ay) < 0.01 && Math.abs(d.p.dx - p.p.dx) <= FADE.movePx + 0.01 && Math.abs(d.p.dy - p.p.dy) <= FADE.movePx + 0.01, `${tag}: ${d.id} drawn where it was not placed`);   // (a step of FADE.movePx or less is no move: fade.ts samePlace)
    const bx1 = d.bx + d.p.w, by1 = d.by + d.p.h;
    const gap = Math.hypot(Math.max(d.bx - d.ax, 0, d.ax - bx1), Math.max(d.by - d.ay, 0, d.ay - by1));
    assert.ok(gap <= (LEAD_MAX[d.id] ?? LEAD_MAX.default!) + 40, `${tag}: ${d.id} stands ${Math.round(gap)} px from its dot`);
    assert.ok(d.bx >= g.vw.x0 - 0.5 && d.by >= g.vw.y0 - 0.5 && bx1 <= g.vw.x1 + 0.5 && by1 <= g.vw.y1 + 0.5, `${tag}: ${d.id} clipped by the view`);
  }
  for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) {
    const a = shown[i]!, b = shown[j]!;
    assert.ok(a.bx + a.p.w <= b.bx || b.bx + b.p.w <= a.bx || a.by + a.p.h <= b.by || b.by + b.p.h <= a.by, `${tag}: ${a.id} and ${b.id} overlap`);
  }
}

test('Lobule names through zooms and pans, every size: at each rest every name is placed for the picture as it stands, near its dot, none missing, none overlapping; nothing pops or slides', () => {
  for (const [nm, w, h] of SIZES) {
    const g = run(w, h);
    rest(g);
    checkRest(g, `${nm} start`);
    let from = { k: 1, x: 0, y: 0 };
    for (const mv of MOVES) {
      g.set({ moving: true });
      for (let i = 1; i <= 20; i++) { const u = i / 20; g.set({ k: from.k + (mv.k - from.k) * u, x: from.x + (mv.x - from.x) * u, y: from.y + (mv.y - from.y) * u }); g.step(); }
      g.set({ moving: false });
      rest(g);
      checkRest(g, `${nm} after zoom ${mv.k} pan ${mv.x},${mv.y}`);
      from = mv;
    }
    // every frame: an opacity changes by at most one frame of a fade or a crossing, and a drawn box moves only with its dot (carried) or not at all
    // (the crossing's weights are eased, fade.ts inWeight: at their steepest a 16 ms frame moves one by about 0.16; a pop moves it by 0.5 or more)
    const fast = 0.25;
    for (let f = 1; f < g.frames.length; f++) {
      const was = new Map(g.frames[f - 1]!.map((d) => [`${d.id}${d.ghost ? '~' : ''}`, d])), now = new Map(g.frames[f]!.map((d) => [`${d.id}${d.ghost ? '~' : ''}`, d]));
      // (a crossing begins: the picture that stood becomes the ghost, where it stood, and the name starts again from nothing at its new place)
      for (const [key, b] of now) if (key.endsWith('~') && !was.has(key)) {
        const a = was.get(b.id);
        if (a) { assert.ok(Math.abs(a.bx - b.bx) < 1 && Math.abs(a.by - b.by) < 1, `${nm} frame ${f}: ${b.id}'s old picture left its place as it began to cross over`); was.set(key, a); was.delete(b.id); }
      }
      for (const key of new Set([...was.keys(), ...now.keys()])) {
        const a = was.get(key), b = now.get(key);
        const da = Math.abs((b?.alpha ?? 0) - (a?.alpha ?? 0));
        assert.ok(da <= fast, `${nm} frame ${f}: ${key} pops (${(a?.alpha ?? 0).toFixed(3)} to ${(b?.alpha ?? 0).toFixed(3)})`);
        if (a && b && !key.endsWith('~') && a.p.dx === b.p.dx && a.p.dy === b.p.dy) continue;
        if (a && b && !key.endsWith('~') && !now.has(`${b.id}~`)) {
          // a new place taken with no crossing: only a small step (fade.ts smallPx) may be taken at once
          assert.ok(Math.abs(a.p.dx - b.p.dx) <= FADE.smallPx + 0.01 && Math.abs(a.p.dy - b.p.dy) <= FADE.smallPx + 0.01, `${nm} frame ${f}: ${key} slid from ${a.p.dx},${a.p.dy} to ${b.p.dx},${b.p.dy} with no crossing`);
        }
      }
    }
  }
});

test('the old rule is gone: a zoom in with every box still in the view is judged again (the names it carried were kept for ever)', () => {
  const g = run(1440, 900);
  rest(g);
  const before = new Map(g.placed);
  g.set({ moving: true }); for (let i = 1; i <= 20; i++) { g.set({ k: 1 + 1.2 * i / 20 }); g.step(); }
  g.set({ moving: false });
  let solved = 0;
  for (let i = 0; i < 60; i++) if (g.step().solved) solved++;
  assert.equal(solved, 1, 'placed again once, at rest');
  assert.ok(g.placed.size > 0, 'names stand');
  assert.notEqual(g.placed, before, 'on the zoomed picture');
});
