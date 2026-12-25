// C-01 (3 Dec review, verified/03-camera.md; Mohammad 30 Nov: "the labels should be unified across the app and act similar way", and 20 Nov on tags "flashing in and out of existence"):
// the figure's own tags (a mark's words, a step's number, a varix's "7.3 mm") ride the picture as the station names do. A slide's glide, a tilt and a follow carry them with the point they name;
// none fades while its carried place stays in the view and off every card, and the placement at rest that follows keeps each one where it stands. Judged on every slide of every talk that stands a
// tag on the body figure, on an iPhone 18 Pro and a Mac. A cut (a point that jumps more than FOLLOW_JUMP px in a frame) still takes them out: tests/figure-cards-return.test.ts. One point
// that jumps alone (re-seated at the view's edge) takes out its own tag only, never the others (4 Dec, seen once the Mac's figure stood centred in the whole room).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grow, hits, within, type Box } from '../src/scene/labels/geometry.ts';
import { AIR_BLOCKER } from '../src/scene/labels/solver.ts';
import { FOLLOW_JUMP } from '../src/scene/labels/ride.ts';
import { loadDecks } from './helpers-slide-labels.ts';
import { cardsFigure, DEVICES, type Drift } from './helpers-figure-cards.ts';

const decks = await loadDecks();
const SCREENS = DEVICES.filter((d) => d.name === 'iPhone Pro' || d.name === 'Mac');

/** The three moves of the picture the review named: a slide's glide (14 px across, 8 up, the camera moving), a tilt (6 px each way and back, the camera still), a follow (1 px a frame for 50 frames). */
const MOVES: { name: string; frames: number; at(i: number, d: Drift): void }[] = [
  { name: 'glide', frames: 50, at: (i, d) => { const u = Math.min(1, i / 40), e = u * u * (3 - 2 * u); d.moving = i < 40; d.dx = 14 * e; d.dy = -8 * e; } },
  { name: 'tilt', frames: 120, at: (i, d) => { d.moving = false; d.dx = 6 * Math.sin((i / 120) * 2 * Math.PI); d.dy = 2 * Math.sin((i / 60) * 2 * Math.PI); } },
  { name: 'follow', frames: 60, at: (i, d) => { d.moving = i < 50; d.dx = Math.min(i, 50); d.dy = 0; } },
];

test('the figure\'s tags ride a glide, a tilt and a follow: none fades while it stands clear, and none moves when the picture comes to rest', () => {
  const bad: string[] = [];
  let tags = 0, slides = 0;
  for (const [deck, stops] of decks) {
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i]!;
      if (s.kind !== 'slide') continue;
      for (const vp of SCREENS) {
        for (const mv of MOVES) {
          const drift: Drift = { dx: 0, dy: 0, moving: false };
          const f = cardsFigure(deck, stops, i, vp, drift, { calipers: true });
          if (!f) break;
          const ids = [...f.ids, ...['varix', 'C1a', 'C1b'].map((c) => 'cal:' + c)].filter((id) => f.fc.shownOf(id)?.a === 1);
          if (!ids.length) break;
          if (mv.name === 'glide') { slides++; tags += ids.length; }
          const walls: Box[] = f.blockers.map((b) => grow(b, AIR_BLOCKER + 2));
          const inner = grow(f.view, -0.5), clear = (b: Box | null) => !!b && within(b, inner) && !walls.some((w) => hits(b, w));
          const where = (id: string, what: string) => `${deck} ${i} (${s.slide.id}) ${vp.name} ${mv.name}: ${id} ${what}`;
          const was = new Map(ids.map((id) => [id, f.fc.shownOf(id)!]));
          // (a tag whose carried place ever left the view or went under a card may fade and be placed again: it is never seen cut)
          const free = new Set(ids);
          // (a tag whose own point jumps (re-seated along its vessel at the view's edge) is cut, alone: it may fade and be placed again)
          const last = new Map(ids.map((id) => [id, f.fc.shownOf(id)!.p]));
          let k = 0;
          const judge = () => {
            for (const id of ids) {
              const w = was.get(id)!, o = f.fc.shownOf(id)!, lp = last.get(id);
              last.set(id, o.p);
              if (lp && o.p && Math.hypot(o.p.x - lp.x, o.p.y - lp.y) > FOLLOW_JUMP) free.delete(id);
              if (!free.has(id) || !w.at || !w.p || !o.p) continue;
              const dx = o.p.x - w.p.x, dy = o.p.y - w.p.y, carried: Box = { x0: w.at.x0 + dx, y0: w.at.y0 + dy, x1: w.at.x1 + dx, y1: w.at.y1 + dy };
              if (!clear(carried)) { free.delete(id); continue; }
              if (o.a < 1) { free.delete(id); bad.push(where(id, `faded to ${o.a.toFixed(2)} while its carried place stood clear`)); continue; }
              if (o.at && (Math.abs(o.at.x0 - carried.x0) > 0.5 || Math.abs(o.at.y0 - carried.y0) > 0.5)) {
                free.delete(id); bad.push(where(id, `stands ${Math.round(o.at.x0 - carried.x0)},${Math.round(o.at.y0 - carried.y0)} px off the place its point carried it to`));
              }
            }
          };
          // (a frame at a time through the move and 40 frames of rest after it, so every frame is judged, the placement at rest too)
          for (let j = 0; j < mv.frames + 40; j++) f.frames(1, () => { if (j < mv.frames) mv.at(k++, drift); }), judge();
        }
      }
    }
  }
  assert.ok(slides > 20, `walked ${slides} slides with tags`);
  assert.deepEqual(bad.slice(0, 40), [], `${bad.length} of ${tags} tags: ${bad.length}`);
});

test('a tag whose slide has gone fades out where it stood: it is painted at every step of its fade, riding the picture, never switched off', () => {
  const bad: string[] = [];
  let tags = 0;
  for (const [deck, stops] of decks) for (let i = 0; i < stops.length; i++) {
    const s = stops[i]!;
    if (s.kind !== 'slide') continue;
    const drift: Drift = { dx: 0, dy: 0, moving: false }, f = cardsFigure(deck, stops, i, DEVICES[0]!, drift, { calipers: true });
    if (!f) continue;
    const ids = [...f.ids, ...['varix', 'C1a', 'C1b'].map((c) => 'cal:' + c)].filter((id) => f.fc.shownOf(id)?.a === 1);
    if (!ids.length) continue;
    tags += ids.length;
    const last = new Map(ids.map((id) => [id, f.fc.shownOf(id)!]));
    f.fc.set([], []);
    // (the next slide's camera glides off under it)
    for (let k = 0; k < 30; k++) f.frames(1, () => { drift.moving = true; drift.dx += 2; }), ids.forEach((id) => {
      const o = f.fc.shownOf(id), w = last.get(id)!;
      if (w.a <= 0) return;
      const a = o?.a ?? 0, seen = o?.painted ?? 0, what = `${deck} ${i} ${id} frame ${k}`;
      if (Math.abs(a - seen) > 0.01) bad.push(`${what}: painted at ${seen.toFixed(2)} where it stands at ${a.toFixed(2)}`);
      if (w.painted - seen > 0.2) bad.push(`${what}: dropped from ${w.painted.toFixed(2)} to ${seen.toFixed(2)} in one frame`);
      if (o?.at && w.at && a > 0 && Math.hypot(o.at.x0 - w.at.x0, o.at.y0 - w.at.y0) > 4) bad.push(`${what}: jumped as it faded`);
      last.set(id, o ?? { ...w, a: 0 });
    });
  }
  assert.ok(tags > 40, `walked ${tags} tags`);
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} faults`);
});
