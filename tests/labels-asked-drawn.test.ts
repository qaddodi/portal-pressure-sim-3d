// Every station a slide names is drawn on the figure, on a phone and on a Mac (4 Dec bug hunt M6: on Budd-Chiari 4, 5, 10, 11, HVPG 12, Outflow 6, Sites 8 and Variceal bleed 7 a name the slide
// asked for was missing while organ names stood). The cause was the camera, not the organ names: the frame kept only a slide's `labels`, so a station its key reading named could
// stand under a card, and a name whose dot is under a card is never drawn. The frame now keeps the stations of the slide's key readings too (decks/hp/plan.ts slideShot, framing rule F3).
// A name may still give way where the free room is truly full: those are counted and the count only goes down.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labelsAt } from '../src/scene/labels/deck-link.ts';
import { loadDecks, slideFigure, SCREENS, type ScreenName } from './helpers-slide-labels.ts';

/** 4 Dec, the names that still give way (the count only goes down). Outflow 6 (pulse): its frame keeps to the portal side (overlay/frames.ts `keyOut`), so on a phone the
 *  atrium, the IVC, the three hepatic veins and the left sinusoids its words name stand under the cards, and on a Mac the atrium does; its frame is its own fix. On a phone too:
 *  HVPG 12's and Sites 8's right sinusoids and Sites 8's lower IVC, which their words name in a frame their `labels` set; Stiffness 14's and 17's spleen. On a Mac: NCPH 9's
 *  liver. (The organ names are asked by an outlined organ where every spot on the organ is taken.) */
const CROWDED_MAX = 13;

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
