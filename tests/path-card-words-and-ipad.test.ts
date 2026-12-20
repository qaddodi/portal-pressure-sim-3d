// Owner, 30 Nov 2026, V3 of the path-card variations (docs/approved/path-card.md): (1) an iPad held upright takes the width rule like a Mac, the whole chart where the card is wide enough for its leaves,
// the small map only on a phone held upright (or where the room is short); (2) the small map says each node's real words under its dot (a condition its own words, an end-point its action), at 12 px or more,
// and keeps today's short words only where a word cannot stand whole in its room. Node only: the layouts are pure functions of width and patient.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';
import { PATHS, pathLayout, patientOf, mapPlaceWords, slots, flat, COL_MIN, CARD_WIDE_MIN, isCardKind } from '../src/ui/charts/path/model.ts';
import { phoneLayout } from '../src/ui/charts/path/data.ts';
import { pathFrame } from '../src/ui/charts/path/frame.ts';
import { widthOf } from '../src/ui/layout/plan.ts';
import { deviceClass } from '../src/ui/layout/device.ts';
import { cardPad } from '../src/ui/layout/card-rules.ts';
import { ctxOf, judge } from './charts-helpers.ts';

const SCREENS = [{ n: 'iPhone 390', w: 390, h: 844 }, { n: 'iPad up', w: 820, h: 1180 }, { n: 'Mac', w: 1440, h: 900 }, { n: 'Mac small', w: 1280, h: 720 }].map((s) => ({ ...s, safe: { top: 0, bottom: 0, left: 0, right: 0 } }));
async function paths() {
  const out: { deck: string; i: number; of: string; patient: unknown }[] = [];
  for (const { id } of UI.decks) {
    const d = (await loadBuiltin(id))!, c = copiedOf(id) as { slides: { tool?: { kind?: string; of?: string; patient?: unknown } }[] } | undefined;
    if (!c) continue;
    d.slides.forEach((_, i) => { const t = c.slides[i]?.tool; if (t?.kind === 'path') out.push({ deck: id, i, of: t.of ?? 'first-visit', patient: t.patient ?? null }); });
  }
  return out;
}

test('an iPad held upright takes the width rule, a phone held upright the small map', async () => {
  assert.equal(phoneLayout('phone-portrait'), true);
  assert.equal(phoneLayout('tablet-portrait'), false);
  const ps = await paths();
  assert.ok(ps.length >= 33);
  for (const vp of SCREENS) for (const p of ps) {
    const W = widthOf(vp as never) - 2 * cardPad(vp.w, vp.h).x - 2, phone = phoneLayout(deviceClass(vp.w, vp.h)), spec = (PATHS as any)[p.of];
    const L = pathLayout(p.of, patientOf(p.of, p.patient as never, null), W, { phone }), wide = isCardKind(spec.kind) ? W >= CARD_WIDE_MIN : W >= slots(spec.tree).n * COL_MIN;
    assert.equal(L.compact, phone || !wide, `${p.deck}.${p.i + 1} ${p.of} ${vp.n} W${Math.round(W)}`);
  }
});

test('the small map says every node\'s real words, at 12 px or more, and falls back to the short words only where a word does not fit', async () => {
  const ps = await paths();
  let words = 0, fell = 0;
  for (const p of ps) {
    const spec = (PATHS as any)[p.of]; if (isCardKind(spec.kind)) continue;
    for (const W of [344, 375, 544]) {
      const patient = patientOf(p.of, p.patient as never, null), m = mapPlaceWords(spec.tree, W);
      if (!m) { fell++; continue; }
      words++;
      for (const { n } of flat(spec.tree)) {
        const want: string = n.id === spec.tree.id ? '' : n.kids ? n.t : (n.r || n.t), got: string = (m.nodes.get(n.id)!.words || []).join(' ').replace(/- /g, '-');
        assert.equal(got, want, `${p.deck}.${p.i + 1} ${p.of} ${n.id} at ${W}`);
        const nd: { x: number } = m.nodes.get(n.id)!; assert.ok(nd.x >= 0 && nd.x <= W, `${p.of} ${n.id} stands inside the card`);
      }
      const f = pathFrame({ of: p.of, patient, opts: { phone: true } }, ctxOf('dark', W, 'phone-portrait'));
      judge(f, 'dark', { onCard: false, slack: 8 });
      const said = new Set(f.shapes.filter((s: any) => s.k === 'text').map((s: any) => s.s));
      for (const { n } of flat(spec.tree)) for (const ln of m.nodes.get(n.id)!.words || []) assert.ok(said.has(ln), `${p.of} ${n.id}: "${ln}" is drawn`);
    }
  }
  assert.ok(words > 20, `${words} maps with their real words, ${fell} kept the short words`);
});
