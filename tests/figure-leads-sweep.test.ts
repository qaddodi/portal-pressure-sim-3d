// Mohammad, 3 Dec (iPhone Pro Max, Sites and causes 2): the words named the splanchnic veins "1" but no 1 stood on the figure, a leader came out from under the words card to the splenic vein, step 3's
// leaders ran to empty liver, and one of them struck through "Right sinusoids 6.7 mmHg". Three root causes in the figure cards (figure-cards.ts), one rule each, judged here on every slide of every talk
// that stands a number or a mark on the body figure, at each of his screens:
//  1. A number never stands under a card: placeStep took "the one that covers least" when its eight places were covered, which was under the words card. Now the nearest clear place (stepSpot), or none.
//  2. A card points only at what is seen: a point under a card or past the view's edge slides along its vessel into view (seenU, the station dots' rule 6); a group member with nothing in view has no leader.
//  3. A leader to a vessel the figure does not draw (the sinusoid beds, which the liver's tissue stands for) ends in a dot on the place, as an organ's does, never at an edge that is not there.
//  4. The names keep off the cards' leaders, not only their boxes (solver `leads`, callout-claims.ts): no name is ever struck through by a leader.
//  5. (review 3 Dec P-07, P-17) No callout's leader crosses another's, a card or another callout's words; a step with no clear spot near it stands farther off on a clean leader, never hidden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crosses, hits, segsCross, type Box } from '../src/scene/labels/geometry.ts';
import { loadDecks } from './helpers-slide-labels.ts';
import { cardsFigure, DEVICES, drawnEdge } from './helpers-figure-cards.ts';

const decks = await loadDecks();
const inside = (p: { x: number; y: number }, b: Box) => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1;
const named = (s: unknown): number[] => [...JSON.stringify([(s as { line?: unknown }).line ?? '', (s as { title?: unknown }).title ?? '']).matchAll(/\{#(\d+)\}/g)].map((m) => Number(m[1]));
const shrink = (b: Box, k: number): Box => ({ x0: b.x0 + k, y0: b.y0 + k, x1: b.x1 - k, y1: b.y1 - k });

test('every numbered step the words name stands on the figure, in view and on no card; every leader runs between seen points, to what it names; no name, number or mark is crossed by one', () => {
  const bad: string[] = [];
  let slides = 0, steps = 0, leads = 0, names = 0;
  for (const [deck, stops] of decks) {
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i]!;
      if (s.kind !== 'slide') continue;
      for (const vp of DEVICES) {
        const f = cardsFigure(deck, stops, i, vp);
        if (!f || !f.ids.length) continue;
        slides++;
        const at = (what: string) => `${deck} ${i} (${s.slide.id}) ${vp.name}: ${what}`;
        const wants = new Set(named(f.copied));
        // (each card's own box: its number or words)
        const own = new Map<string, Box>();
        for (const id of f.ids) { const p = f.fc.placedOf(id); if (p?.ok) own.set(id, p.box); }
        for (const n of wants) {
          steps++;
          const p = f.fc.placedOf(`step:${n}`);
          if (!p || !p.ok) { bad.push(at(`step ${n} is named in the words but not drawn`)); continue; }
          if (!(p.box.x0 >= f.view.x0 && p.box.x1 <= f.view.x1 && p.box.y0 >= f.view.y0 && p.box.y1 <= f.view.y1)) bad.push(at(`step ${n} stands out of view`));
          for (const b of f.blockers) if (hits(shrink(p.box, 1), b)) bad.push(at(`step ${n} stands under a card`));
        }
        for (const [id, box] of own) {
          const p = f.fc.placedOf(id)!;
          for (const l of p.leads) {
            if (!l.seg || !l.p) continue;
            leads++;
            const end = { x: l.seg[2], y: l.seg[3] };
            if (!inside(l.p, f.view)) bad.push(at(`${id}'s leader points out of view`));
            for (const b of f.blockers) {
              if (inside(l.p, b)) bad.push(at(`${id}'s leader points under a card`));
              if (crosses(l.seg[0], l.seg[1], l.seg[2], l.seg[3], shrink(b, 1))) bad.push(at(`${id}'s leader runs under a card`));
            }
            // (it ends on what it names: at the point (a dot), or on the vessel's edge, never more than the edge's cap (3.3 half widths) and its air short of it)
            // (tag-lead.ts caps the end at 3.3 half widths of the vessel plus 1 px of air, so the cap grows with the zoom: a Mac's figure 25 px wider, 4 Dec one left edge, ends 30.1 and 30.4 px off, a bound of 32 holds the rule's own cap at this zoom)
            if (Math.hypot(end.x - l.p.x, end.y - l.p.y) > 32) bad.push(at(`${id}'s leader ends ${Math.round(Math.hypot(end.x - l.p.x, end.y - l.p.y))} px off its point`));
            for (const [o, ob] of own) if (o !== id && crosses(l.seg[0], l.seg[1], l.seg[2], l.seg[3], ob)) bad.push(at(`${id}'s leader runs through ${o}`));
          }
          // a leader without a dot ends on a vessel the figure draws; one to a vessel it does not draw has its dot
          const spec = f.cards.find((c) => c.id === id)!;
          const edges = 'edges' in spec.anchor ? spec.anchor.edges : 'edge' in spec.anchor ? [spec.anchor.edge] : [];
          p.leads.forEach((l, k) => {
            const e = edges[k];
            if (!l.seg || !e) return;
            if (!l.dotted && !drawnEdge(e)) bad.push(at(`${id}'s leader ends on the edge of ${e}, which the figure does not draw`));
            if (l.dotted && drawnEdge(e)) bad.push(at(`${id}'s leader to the drawn ${e} ends in a dot`));
          });
        }
        // (no callout's leader crosses another callout's leader: review 3 Dec P-07, HUMANIZED-DESIGN section 6)
        const segs = [...own.keys()].flatMap((id) => f.fc.placedOf(id)!.leads.flatMap((l) => (l.seg ? [{ id, seg: l.seg }] : [])));
        for (let a = 0; a < segs.length; a++) for (let c = a + 1; c < segs.length; c++) {
          if (segs[a]!.id !== segs[c]!.id && segsCross(segs[a]!.seg, segs[c]!.seg)) bad.push(at(`${segs[a]!.id}'s leader crosses ${segs[c]!.id}'s`));
        }
        for (const d of f.ctl.out) {
          if (d.kind !== 'station' || d.ghost || d.alpha < 0.5) continue;
          names++;
          const b = { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h };
          for (const l of f.fc.leads) if (crosses(l[0], l[1], l[2], l[3], shrink(b, 1))) { bad.push(at(`a leader runs through the name ${d.id}`)); break; }
        }
      }
    }
  }
  console.log(`${slides} slide screens, ${steps} named steps, ${leads} leaders, ${names} names`);
  assert.ok(slides > 50 && steps > 20 && leads > 100 && names > 200, `${slides} slide screens, ${steps} named steps, ${leads} leaders, ${names} names judged`);
  assert.deepEqual(bad, []);
});

test('a leader to a vessel the figure does not draw ends in a dot; to one it draws, on its edge with no dot', () => {
  assert.equal(drawnEdge('SIN_RR'), false, 'the sinusoid beds are not drawn on the body figure (network.ts presenceOf)');
  assert.equal(drawnEdge('PV_TRUNK'), true);
});
