// The hepatic artery in a printed figure's key (owner, 14 Dec 2026, his pick "Keep red, name it"): the artery keeps its own red under every lens, so a printed figure whose lens key is a
// colour SCALE and whose picture shows the artery names it in the key with a swatch of its own red, "Hepatic artery (not on this scale)", and its caption sentence ends "; the hepatic artery
// keeps its own red." Whether the picture shows it is read off the scene when the picture is drawn (scene/artery-shot.ts, figures/in-app.ts drawFigure: `data-artery` on the SVG's root),
// never typed per slide. The rule is pinned over every figure of every talk, single and grouped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { readArtery, tagArtery, tagPanel } from '../src/ui/deck/figures/group.ts';
import { arteryKey, legendOf } from '../src/ui/deck/figures/legend.ts';
import { handoutHTML, figKeyHTML } from '../src/ui/deck/handout.ts';
import { keyModel } from '../src/scene/labels/key.ts';
import { ARTERY_MIN_PX, arteryInRoom, lengthIn } from '../src/scene/artery-shot.ts';
import { LENS_TOKENS } from '../src/scene/lenses/tokens.copied.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const NAMED = 'Hepatic artery (not on this scale)', OWN = '; the hepatic artery keeps its own red.';

test('how much of the artery a room holds: segments clipped to the room; a stub under the least length, or a course outside, is none', () => {
  const room = { x: 0, y: 0, w: 100, h: 100 };
  assert.equal(lengthIn([[[10, 50], [90, 50]]], room), 80);
  assert.equal(lengthIn([[[-50, 50], [50, 50]]], room), 50, 'clipped at the edge');
  assert.equal(lengthIn([[[-50, -10], [150, -10]]], room), 0, 'above the room');
  assert.equal(lengthIn([[[10, 10], [Number.NaN, 10], [20, 20]]], room), 0, 'a point behind the camera breaks the line');
  assert.equal(arteryInRoom({ kind: 'artery', lines: [[[98, 50], [98 + ARTERY_MIN_PX, 50]]] }, room), null, 'a stub at the edge');
  assert.equal(arteryInRoom({ kind: 'arteriole', lines: [[[40, 40], [60, 40]]] }, room), 'arteriole');
  assert.equal(arteryInRoom(null, room), null, 'a view that draws none');
});

test('the tag rides the SVG root and survives the panel tag', () => {
  const svg = '<svg viewBox="0 0 10 10"><g/></svg>';
  assert.equal(readArtery(svg), null);
  const t = tagPanel(tagArtery(svg, 'artery'), { label: 'Day 0', lens: 'heat' });
  assert.equal(readArtery(t), 'artery');
  assert.equal(readArtery(tagArtery(t, null)), null);
  assert.equal(readArtery(tagArtery(t, 'arteriole')), 'arteriole');
});

test('a scale key names the artery in its own red; a swatch key (the streams) and Anatomy are as they were', () => {
  const scales = ['pressure', 'heat', 'drop', 'since', 'delta', 'flow', 'velocity', 'oxygen'].filter((l) => figKeyHTML(l).includes('fk-bar'));
  assert.ok(scales.includes('heat') && scales.includes('pressure') && scales.includes('drop'), `scale lenses: ${scales.join(', ')}`);
  for (const l of scales) {
    const k = figKeyHTML(l, 'artery');
    assert.ok(k.includes(NAMED) && k.includes(LENS_TOKENS.light.artery), `${l}: named, in the artery's red`);
    assert.ok(!figKeyHTML(l).includes('Hepatic artery'), `${l}: not named where the picture shows none`);
    assert.ok(figKeyHTML(l, 'arteriole').includes('Hepatic arteriole (not on this scale)'), `${l}: the lobule's arteriole by its own name`);
    assert.ok(legendOf({ view: 'body', lens: l, key: keyModel(l, 'light'), names: [], artery: 'artery' }).sentence.endsWith(OWN), `${l}: the caption says it`);
  }
  assert.equal(figKeyHTML('origin', 'artery'), figKeyHTML('origin'), 'the streams key has its own artery swatch');
  assert.equal(figKeyHTML(null, 'artery'), '');
  assert.notEqual(arteryKey('artery').colour, '', 'a colour');
});

test('every printed figure with a scale key whose picture shows the artery names it, in its key and its caption; one that does not show it never does', async () => {
  let named = 0, scaled = 0;
  for (const id of IDS) {
    const d = (await loadBuiltin(id))!;
    const asks = figureAsks(d);
    // (every other figure shows the artery, so single figures and groups both meet the rule: a group names it when any panel of that lens shows it)
    const figs = new Map(asks.map((a, i) => {
      const svg = `<svg data-fig="${a.block}" viewBox="0 0 340 280"><text>Portal vein 21.0</text></svg>`;
      return [a.block, tagArtery(a.label || a.button ? tagPanel(svg, { label: a.label ?? 'b', lens: a.lens ?? null }) : svg, i % 2 ? 'artery' : null)];
    }));
    const html = handoutHTML(d, [], '', undefined, figs);
    for (const fig of html.split(/<figure class="fig/).slice(1)) {
      const body = fig.slice(0, fig.indexOf('</figure>')), ids = [...body.matchAll(/data-fig="([^"]+)"/g)].map((m) => m[1]!);
      const shows = ids.some((b) => readArtery(figs.get(b) ?? '') === 'artery'), scale = body.includes('fk-bar');
      if (!scale) { assert.ok(!body.includes(NAMED), `${id}: no scale key, no artery swatch`); continue; }
      scaled++;
      if (shows) {
        named++;
        assert.ok(body.includes(NAMED), `${id} ${ids[0]}: the scale key names the artery`);
        assert.ok(body.includes('the hepatic artery keeps its own red'), `${id} ${ids[0]}: the caption says it keeps its own red`);
      } else assert.ok(!body.includes(NAMED) && !body.includes('keeps its own red'), `${id} ${ids[0]}: a picture without the artery does not name it`);
    }
  }
  assert.ok(scaled > 10 && named > 0, `${named} of ${scaled} scale-keyed figures named the artery`);
});
