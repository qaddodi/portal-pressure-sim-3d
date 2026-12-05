// Every station a slide names is drawn on the figure, on a phone and on a Mac (4 Dec bug hunt M6: on Budd-Chiari 4, 5, 10, 11, HVPG 12, Outflow 6, Sites 8 and Variceal bleed 7 a name the slide
// asked for was missing while organ names stood). The cause was the camera, not the organ names: the frame kept only a slide's `labels`, so a station its key reading named could
// stand under a card, and a name whose dot is under a card is never drawn. The frame now keeps the stations of the slide's key readings too (decks/hp/plan.ts slideShot, framing rule F3).
// A name may still give way where the free room is truly full: those are counted and the count only goes down.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labelsAt } from '../src/scene/labels/deck-link.ts';
import { loadDecks, slideFigure, SCREENS, type ScreenName } from './helpers-slide-labels.ts';
import { budgets } from './budgets.ts';

/** 4 Dec, the names that still give way (the count only goes down). Outflow 6 (pulse) is framed as the route to its stations now (overlay/frames.ts) and names all it asks. On a phone:
 *  HVPG 12's and Sites 8's right sinusoids and Sites 8's lower IVC, which their words name in a frame their `labels` set; Stiffness 14's and 17's spleen. On a Mac: NCPH 9's
 *  liver. (The organ names are asked by an outlined organ where every spot on the organ is taken.)
 *  4 Dec, later: the helper planned the Mac's room for the whole plate's shape while the app plans it for the slide's shot (camera audit D2), so it judged a narrower, zoomed-out room than
 *  the app shows. Since "Figure fills the free room" a wide screen has one room for every shape and the helper sees the app's picture: three more Mac names that the app already lost
 *  (their organ or dot stands past the screen's right edge in the 923 px room the app gave them before this change too): Sites 8's lower IVC, Stiffness 14's and 17's spleen. */
const CROWDED_MAX = budgets(import.meta.url).CROWDED_MAX;

test('every station a slide names is drawn, phone and Mac, every slide of every talk', async () => {
  const lost: string[] = []; let asked = 0;
  for (const [id, stops] of await loadDecks()) {
    for (let i = 0; i < stops.length; i++) {
      if (stops[i]!.kind !== 'slide') continue;
      for (const sc of Object.keys(SCREENS) as ScreenName[]) {
        const f = slideFigure(id, stops, i, sc);
        // (a centred panel over the figure stands its names aside, deck-link.ts `panel`)
        const sl = (stops[i] as { slide: { vignette?: unknown; question?: unknown } }).slide;
        const beat = sl.vignette || sl.question ? 1 : 0;
        if (!f || f.panel || labelsAt(stops, { stop: i, beat }, id).panel) continue;
        f.settle();
        const out = new Set(f.ctl.out.filter((d) => !d.ghost && d.alpha > 0.5).map((d) => d.id));
        const listed = new Set(f.ctl.active().map((m) => m.id));
        for (const n of new Set([...f.named, ...f.shown])) {
          if (!listed.has(n)) continue;
          asked++;
          if (!out.has(n)) lost.push(`${id}#${i} ${sc} ${n}`);
        }
      }
    }
  }
  console.log(`asked names judged ${asked}, not drawn ${lost.length}`);
  assert.ok(asked > 600, `${asked}`);
  assert.ok(lost.length <= CROWDED_MAX, `${lost.length} asked names not drawn (budget ${CROWDED_MAX}): ${lost.join('; ')}`);
});

test('Outflow 6 (the right atrium\'s pressure carried back to the portal vein) draws every name it asks, with no leader across a vein, on every phone size (390 px, his iPhone 18 Pro and Pro Max)', async () => {
  const { segsCross, nearestOn } = await import('../src/scene/labels/geometry.ts');
  const stops = new Map(await loadDecks()).get('outflow')!;
  const i = stops.findIndex((s) => s.kind === 'slide' && s.slide.id === 'pulse');
  const was = SCREENS.phone;
  try {
    for (const [w, h] of [[390, 844], [402, 874], [440, 956]] as const) {
      (SCREENS as { phone: unknown }).phone = { ...was, w, h };
      const f = slideFigure('outflow', stops, i, 'phone')!;
      f.settle();
      const live = f.ctl.out.filter((d) => !d.ghost && d.alpha > 0.5), out = new Set(live.map((d) => d.id));
      const asked = [...new Set([...f.named, ...f.shown])].filter((n) => !n.startsWith('organ:'));
      assert.ok(asked.length >= 8, `${w}: ${asked}`);   // (eight since 4 Dec: the left sinusoids have no name of their own, 9981b731b)
      assert.deepEqual(asked.filter((n) => !out.has(n)), [], `${w}: every asked name stands`);
      for (const d of live) {
        if (d.kind !== 'station' || !d.dot || !d.anchor || d.id.startsWith('organ:')) continue;
        const [px, py] = nearestOn({ x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h }, d.anchor.x, d.anchor.y);
        const len = Math.hypot(px - d.anchor.x, py - d.anchor.y);
        if (len <= 20) continue;
        const k = 8 / len, seg: [number, number, number, number] = [d.anchor.x + (px - d.anchor.x) * k, d.anchor.y + (py - d.anchor.y) * k, px, py];
        assert.ok(!f.lines.some((v) => segsCross(seg, [v[0], v[1], v[2], v[3]])), `${w}: ${d.id}'s leader crosses a vein`);
      }
    }
  } finally { (SCREENS as { phone: unknown }).phone = was; }
});
