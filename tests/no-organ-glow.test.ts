// No organ wears a halo anywhere (Mohammad, 9 Dec 2026, on the iPhone capture of Ascites slide 9 at cde91461, the cirrhotic liver ringed in white: "No need for liver glow anywhere",
// then "Yes no halos anywhere on organs"; docs/approved/organ-glow.md). The one place an organ's glow is made is OrganPins.glowOf, behind `organTakesGlow`. This walks every slide of every
// talk, feeds the organs the slide pins (its `glow`, `spot`, terms and `lapseGlow`) to the pins, and checks that no organ gets a glow mask, and that the gate is the only road.
// The liver's lymph dew keeps its own soft edge glow (disease/weep.ts, docs/approved/lymph-dew.md): it is not an organ glow and is not touched here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BufferGeometry, Group, Mesh, ShaderMaterial, Vector3, Vector4 } from 'three';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { RW_IDS } from '../src/decks/rw/copied/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { loadSource } from '../src/decks/source.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { figureCalls } from '../src/ui/deck/figure-calls.ts';
import { OrganPins, ORGANS_WITHOUT_OUTLINE, organTakesOutline } from '../src/scene/highlight.ts';
import type { CelObject } from '../src/scene/materials/cel.ts';
import { ORGAN_STYLE } from '../src/scene/organs/layer.ts';
import { ORGANS_TAKE_GLOW, organTakesGlow } from '../src/scene/organs/glow-mask.ts';

const decks: CopiedDeck[] = [];
for (const id of AG_IDS) decks.push((await loadAgDeck(id)) as unknown as CopiedDeck);
for (const id of RW_IDS) decks.push((await loadSource(id)) as unknown as CopiedDeck);
for (const id of HP_IDS) decks.push(await loadHpDeck(id));

const fakeOrgan = (): CelObject => {
  const ink = new ShaderMaterial({ uniforms: { hiPx: { value: 0 }, hiOn: { value: 0 }, hiDir: { value: 0 }, hiOffset: { value: 0 }, reveal: { value: 1 }, hiColor: { value: new Vector3() } } });
  const toon = new ShaderMaterial({ uniforms: { fade: { value: 1 }, cut: { value: new Vector4() } } });
  const group = new Group(); new Group().add(group);
  const toonMesh = new Mesh(new BufferGeometry(), toon); group.add(toonMesh, new Mesh(toonMesh.geometry, ink));
  return { group, ink, toon, toonMesh } as unknown as CelObject;
};

test('no organ takes a glow: the gate answers false for every organ the layer knows', () => {
  assert.equal(ORGANS_TAKE_GLOW, false);
  for (const id of Object.keys(ORGAN_STYLE)) assert.equal(organTakesGlow(id), false, id);
  assert.equal(organTakesGlow('liver'), false);
});

test('no slide of any talk makes any organ glow: every organ it pins gets its outline and no glow mask', () => {
  let slides = 0, liverSlides = 0, pinned = 0;
  for (const d of decks) for (const s of d.slides) {
    slides++;
    const p = figurePlan(s), c = figureCalls(p, {});
    const at = `${d.id}/${s.id}`;
    const ids = [...new Set([...c.pins])];
    if (ids.includes('liver')) liverSlides++;
    if (!ids.length) continue;
    pinned++;
    const organs = new Map(ids.map((id) => [id, fakeOrgan()] as const));
    const pins = new OrganPins();
    pins.set(ids);
    for (let i = 0; i < 40; i++) pins.step(50, organs);
    assert.equal(pins.glowing, false, `${at}: an organ glows (${ids.join(', ')})`);
    assert.equal(pins.glowAmount, 0, `${at}`);
    for (const [id, o] of organs) {
      assert.equal(o.group.children.filter((m) => m.name.startsWith('highlight/glow/')).length, 0, `${at}: ${id} has a glow mesh`);
      assert.equal(o.ink.uniforms.hiOn!.value, organTakesOutline(id) ? 1 : 0, `${at}: ${id} ${organTakesOutline(id) ? 'keeps' : 'wears no'} outline`);
    }
  }
  assert.ok(slides > 500 && pinned > 20 && liverSlides > 5, `${slides} slides, ${pinned} pin organs, ${liverSlides} pin the liver`);
});

test('a lit liver (tapped, pinned, or a lapse glow) never makes a glow: the one road, highlight.ts glowOf, asks the gate first', () => {
  const hl = readFileSync(new URL('../src/scene/highlight.ts', import.meta.url), 'utf8');
  const from = hl.indexOf('private glowOf('), body = hl.slice(from, hl.indexOf('step(dtMs', from));
  assert.ok(body.indexOf('organTakesGlow(id)') > 0 && body.indexOf('organTakesGlow(id)') < body.indexOf('organMask('), 'the gate comes before any mask is made');
  assert.equal((hl.match(/organMask\(/g) ?? []).length, 1, 'organMask is called in one place only');
  const liver = fakeOrgan(), pins = new OrganPins();
  pins.set(['liver']); pins.select(['liver']);
  for (let i = 0; i < 40; i++) pins.step(50, new Map([['liver', liver]]));
  assert.equal(pins.glowing, false);
  assert.equal(liver.group.children.filter((m) => m.name.startsWith('highlight/glow/')).length, 0);
});

test('no slide authors an organ glow: the slides that name the liver still ask for it, and it takes neither a halo nor a pinned outline', () => {
  const where = decks.flatMap((d) => d.slides.map((s) => ({ d, s }))).filter(({ s }) => ((s as { glow?: unknown }).glow as unknown[] | undefined)?.includes?.('liver'));
  assert.ok(where.length >= 1, 'a slide still names the liver');
  for (const { d, s } of where) {
    const ids = figureCalls(figurePlan(s), {}).pins, at = `${d.id}/${(s as { id?: string }).id}`;
    assert.ok(ids.includes('liver'), `${at}: the slide still names the liver`);
    const liver = fakeOrgan(), pins = new OrganPins();
    pins.set(ids);
    for (let i = 0; i < 40; i++) pins.step(50, new Map([['liver', liver]]));
    assert.equal(liver.ink.uniforms.hiOn!.value, 0, `${at}: the liver's ink line stays its own`);
  }
});

// THE LIVER'S PALE OUTLINE (Mohammad, 9 Dec 2026, Ascites talk, "Schistosomiasis stays dry, and cirrhosis fills": "I thought we're not doing outline for the liver anymore"). A pinned or tapped organ's
// ink line turns to its brighter highlight colour; on the liver that read as a pale outline round it. OrganPins.step is the only writer of an organ's hiOn and asks organTakesOutline first.
test('the liver wears no pinned or tapped outline, however it is lit; every other organ still does', () => {
  assert.ok(ORGANS_WITHOUT_OUTLINE.has('liver'));
  assert.equal(organTakesOutline('liver'), false);
  for (const id of Object.keys(ORGAN_STYLE)) assert.equal(organTakesOutline(id), id !== 'liver', id);
  for (const how of ['set', 'select', 'both'] as const) {
    const liver = fakeOrgan(), spleen = fakeOrgan(), pins = new OrganPins();
    if (how !== 'select') pins.set(['liver', 'spleen']);
    if (how !== 'set') pins.select(['liver', 'spleen']);
    for (let i = 0; i < 40; i++) pins.step(50, new Map([['liver', liver], ['spleen', spleen]]));
    assert.equal(liver.ink.uniforms.hiOn!.value, 0, `liver, lit by ${how}`);
    assert.equal(spleen.ink.uniforms.hiOn!.value, 1, `spleen, lit by ${how}`);
  }
});
