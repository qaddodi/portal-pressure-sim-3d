// new-feature: src/ui/cards (the responder ruler, mock 53, owner 21 Dec 2026)
// The PREDESCI card draws its response rule as a ruler with the patient's HVPG fall marked. Node only: the pure model, then the real slide's card part rendered on the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { rulerOf, rulerMax } from '../src/ui/cards/responder-ruler.ts';
import { RESPONSE_CUT } from '../src/ui/cards/ratings.ts';
import { RESPONSE } from '../src/decks/overlay/controls.ts';

const readings = (before: number | null, now: number | null) => (k: string, at?: string) => (k === 'hvpg' ? (at ? before : now) : undefined);

test('the ruler puts a fall on a scale of three cut-offs, the cut a third along, and names the side', () => {
  const cut = RESPONSE_CUT.acute, m = rulerOf(readings(11.1, 9.5), 'predesci', 'acute');
  assert.deepEqual([m.before, m.now, m.fall], ['11.1', '9.5', '14%']);
  assert.equal(m.cutAt, cut);
  assert.equal(m.cut, Math.round((cut / rulerMax(cut)) * 1000) / 10);
  assert.equal(m.at, Math.round((14.414 / rulerMax(cut)) * 1000) / 10);
  assert.equal(m.side, 'over');
  assert.deepEqual(m.ticks.map((t) => t.text), ['0%', '10%', '20%', '30%']);
  assert.deepEqual(m.ticks.filter((t) => t.cut).map((t) => t.text), ['10%']);
  const after = rulerOf(readings(16.8, 13), 'after', 'secondary');
  assert.deepEqual([after.cutAt, rulerMax(after.cutAt), after.ticks.at(-1)!.text, after.ticks.find((t) => t.cut)?.text], [20, 40, '40%', '20%'], 'the cut after a bleed is 20% on a scale to 40%');
  assert.equal(rulerOf(readings(11.1, 10.6), 'predesci', 'acute').side, 'under');
  assert.equal(rulerOf(readings(11.1, 5), 'predesci', 'acute').at! <= 100, true, 'a fall past the scale stands at its end');
  assert.equal(rulerOf(readings(11.1, 12), 'predesci', 'acute').at, 0, 'a rise stands at the start');
});

test('a reading that is not in leaves the mark off and the numbers as dashes', () => {
  const m = rulerOf(readings(null, 9.5), 'predesci', 'acute');
  assert.equal(m.at, null);
  assert.equal(m.side, null);
  assert.equal(m.fall, '—');
  const stented = rulerOf(readings(11.1, 9.5), 'predesci', 'acute', { now: true });
  assert.deepEqual([stented.before, stented.now, stented.fall, stented.at, stented.side], ['11.1', '—', '—', null, null], 'an HVPG that is not read now (a stent in, a blocked vein) is a dash and has no fall');
  assert.equal(rulerOf(readings(11.1, 9.5), 'predesci', 'acute', { before: true }).before, '—', 'nor one that was not read at the baseline');
});

test('the PREDESCI slide carries the ruler, and the card part draws it for each response button', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { ResponderRuler } = await server.ssrLoadModule('/src/ui/cards/ResponderRuler.tsx');
    const deck = await reg.loadBuiltin('landmark-trials');
    const slide = deck.slides.find((s: { id: string }) => s.id === 'predesci-test');
    assert.deepEqual(slide.ruler, { from: 'predesci', rule: 'acute', kind: 'choice', whose: 'his' });
    assert.ok(slide.controls?.response || slide.controls?.compare, 'the response buttons stand under it');
    const html = (before: number, now: number) => renderToStaticMarkup(createElement(ResponderRuler, { slide, read: readings(before, now) }));
    const usual = html(11.1, 9.5);
    assert.match(usual, /class="pz-rl"/);
    assert.match(usual, /aria-label="HVPG 11\.1 before and 9\.5 on propranolol, a fall of 14%\./);
    assert.match(usual, /class="pz-rl-mark" style="--p:48"/);
    for (const [now, side] of [[10.6, 'carvedilol'], [8, 'propranolol']] as const) assert.match(html(11.1, now), new RegExp(`his fall is on the ${side} side`));
    assert.match(usual, />Carvedilol<\/span><span[^>]*>Propranolol</);
    // (every other slide whose words state the response rule draws it too: the rule is on the ruler, the fall's two bands name its sides, the cut after a bleed is 20%)
    for (const [id, sid, rule] of [['carvedilol', 'start', 'primary'], ['varices', 'predesci', 'primary'], ['treatment', 'carv-sin', 'primary'], ['ten-years', 'carv', 'primary'], ['next-bleed', 'nsbb', 'secondary']] as const) {
      const d = await reg.loadBuiltin(id), sl = d.slides.find((x: { id: string }) => x.id === sid);
      assert.equal(sl.ruler?.kind, 'fall', `${id}/${sid}`);
      assert.equal(sl.ruler.rule, rule, `${id}/${sid}`);
      const out = renderToStaticMarkup(createElement(ResponderRuler, { slide: sl, read: readings(16.8, 13) }));
      assert.match(out, new RegExp(`Under ${RESPONSE_CUT[rule]}%</span><span[^>]*>${RESPONSE_CUT[rule]}% or more<`), `${id}/${sid} names the two bands`);
      assert.doesNotMatch(out, /Carvedilol<\/span>/, `${id}/${sid} is not a choice between drugs`);
    }
    // (the card asks the stent rule itself, hv-flag.ts: with a stent in now it prints no HVPG, leaves the mark off and says why; a blocked vein the same)
    const beside = (extra: Record<string, number>) => renderToStaticMarkup(createElement(ResponderRuler, { slide, read: (k: string, at?: string) => (at ? undefined : extra[k]) ?? readings(11.1, 9.5)(k, at) }));
    for (const [extra, why] of [[{ tipsFlow: 1.1 }, 'not read with a stent in'], [{ hvpgValid: 0 }, 'not measurable']] as const) {
      const out = beside(extra);
      assert.match(out, new RegExp(`aria-label="HVPG ${why}"`));
      assert.doesNotMatch(out, /9\.5/, 'no HVPG number for that state');
      assert.match(out, /class="pz-rl-bar"[^>]* data-off=""/, 'the mark is off');
    }
    // (a slide with no ruler draws none)
    assert.equal(renderToStaticMarkup(createElement(ResponderRuler, { slide: { ...slide, ruler: undefined }, read: readings(11.1, 9.5) })), '');
  } finally { await server.close(); }
});

test('the None and Strong buttons\' lines no longer print the numbers the ruler shows', () => {
  const lines = RESPONSE['landmark-trials/predesci-test']!.lines.filter((l): l is string => !!l);
  assert.equal(lines.length, 2);
  for (const l of lines) assert.doesNotMatch(l, /\{hvpg/, 'the ruler carries the readings');
});
