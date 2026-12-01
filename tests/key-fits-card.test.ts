// "Why is the lens legend not down in the teaching card? It definitely fits. But also can drop cm/s and stuff. Need to make sure we fit those almost always" (Mohammad, 28 Nov, iPhone, TIPS Doppler 5 and 6).
// Root cause: key-dock.ts dockKey judged ONLY the key's full words ("Velocity cm/s  Slow  Fast", 186 px; "Direction  Hepatopetal  Reversed", 225 px) against the room beside the nav pill (175 px on a 393 px phone); a key
// a few px too wide went to a row ABOVE the card, floating over the figure, although the card's foot had room for a leaner key. The dock now also tries the key without its unit, then (named swatches) without its name, in the card's foot.
// Pinned here over every talk, slide and beat, and every lens, on every screen: how many keys stand outside the card, and that a key that gave up its unit is never the unit nowhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { keyAtStop } from '../src/scene/labels/deck-link.ts';
import { keyModel, keyLeans, KEY_LENSES } from '../src/scene/labels/key.ts';
import { SCREENS, dockOf, outside } from './key-dock-helpers.ts';
import { coreBeats, CORE } from './core-walk.ts';
import { barOf, credRow } from '../src/ui/layout/plan.ts';
import { layoutOf } from '../src/ui/layout/rules2d.ts';
import { PHONE_PILL_DRAWN } from '../src/scene/labels/key-dock.ts';

test('the two keys from the captures stand beside the pill on a 393 px phone (they stood above the card)', () => {
  const v = dockOf('iphone-15', 'velocity', 'dark', true).d, dir = dockOf('iphone-15', 'direction', 'dark', true).d;
  assert.equal(dockOf('iphone-15', 'velocity', 'dark', false).d.at, 'above-pill', 'before: Velocity cm/s Slow Fast floated');
  assert.equal(dockOf('iphone-15', 'direction', 'dark', false).d.at, 'above-pill', 'before: Direction Hepatopetal Reversed floated');
  // (the key keeps its words on two rows when the swatches fit one row, else gives up its unit, then its name)
  assert.equal(v.at, 'beside-pill'); assert.equal(dir.at, 'beside-pill');
  assert.ok(v.wrap !== null || v.lean === 'unit'); assert.ok(dir.wrap !== null || dir.lean === 'bare');
});

test('how often a key stands outside the card: every lens, every screen (almost never)', () => {
  const rows: string[] = [];
  let before = 0, after = 0, n = 0;
  for (const name of Object.keys(SCREENS) as (keyof typeof SCREENS)[]) {
    for (const look of ['dark', 'light'] as const) for (const lens of KEY_LENSES) {
      if (!keyModel(lens, look)) continue;
      n++;
      const a = dockOf(name, lens, look, false), b = dockOf(name, lens, look, true);
      if (outside(a.d, a.vp)) before++;
      if (outside(b.d, b.vp)) { after++; rows.push(`${name} ${look} ${lens}`); }
    }
  }
  console.log(`keys outside the card: ${before} of ${n} before, ${after} after`);
  // what still stands outside, pinned (a ratchet: it only shrinks): the five-dot and three-dot keys (Origin, First pass, System) on a phone or a small iPad where the data card does not hold them. Every ramp and swatch key on every
  // other screen stands in the card (the 1280 x 720 window's ramp keys joined them on 28 Nov: key-dock.ts CARD_FOOT_GAP_MIN).
  const known = (r: string) => /^(iphone-se|iphone-15|iphone-max|ipad-mini) \w+ (origin|firstpass|system)$/.test(r) || /^iphone-se \w+ direction$/.test(r);
  assert.deepEqual(rows.filter((r) => !known(r)), [], 'a key outside the card that is not on the known list');
  assert.ok(after < before / 1.5, `${before} outside before, ${after} after`);
});

test('every slide of every talk: its key stands in the card on every screen but a few; none is dropped to nothing', async () => {
  let keys = 0, out = 0; const bad: string[] = [];
  for (const { id } of UI.decks) {
    const stops = stopsOf((await loadBuiltin(id))!);
    for (let i = 0; i < stops.length; i++) {
      const lens = keyAtStop(stops, i, 0);
      if (!lens || !keyModel(lens, 'dark')) continue;
      for (const name of ['iphone-se', 'iphone-15', 'iphone-max', 'ipad-mini', 'ipad-portrait', 'mac'] as const) {
        keys++;
        const { d, vp } = dockOf(name, lens, 'dark', true);
        if (outside(d, vp)) { out++; bad.push(`${id}#${i} ${lens} ${name}`); }
      }
    }
  }
  console.log(`slide keys outside the card: ${out} of ${keys}`, [...new Set(bad.map((b) => b.split(' ').slice(1).join(' ')))].join('; '));
  assert.ok(keys > 1000, `keys walked: ${keys}`);
  assert.ok(out * 20 <= keys, `${out} of ${keys} slide keys outside the card`);
});

test('a key that gave up its name still names its swatches in words; a ramp never gives up its name', () => {
  for (const lens of KEY_LENSES) {
    const m = keyModel(lens, 'dark')!;
    if (keyLeans(m).bare) assert.ok(m.swatches && m.swatches.every((s) => s.label.length > 0), `${lens}: swatches carry words`);
    if (m.scale) assert.equal(keyLeans(m).bare, false, `${lens}: a bare bar says nothing`);
  }
});

// The twelve core talks (the ten-out-of-ten plan, move 4, rule 2: "nothing sits outside its card"). No known list here: every beat the figure wears a lens on, on every screen, in both looks, its key stands in the card (or, on a phone
// on its side or a wide screen without a words card, where the pill is its place), whole on the screen and clear of the nav pill.
test('every talk (the core twelve and the other thirty): every beat, every lens, every screen, both looks: the key stands in its card, on the screen, clear of the pill', async () => {
  const beats = await coreBeats(), outsideAt: string[] = [], badBox: string[] = [];
  let keys = 0;
  for (const b of beats) {
    if (!b.dockLens) continue;
    for (const look of ['dark', 'light'] as const) {
      if (!keyModel(b.dockLens, look)) continue;
      for (const name of Object.keys(SCREENS) as (keyof typeof SCREENS)[]) {
        keys++;
        const { d, vp, words } = dockOf(name, b.dockLens, look, true), at = `${b.where} ${b.dockLens} ${look} ${name}`;
        if (outside(d, vp)) outsideAt.push(`${at}: ${d.at}`);
        const x = d.box;
        if (x.x0 < -0.5 || x.y0 < -0.5 || x.x1 > vp.w + 0.5 || x.y1 > vp.h + 0.5) badBox.push(`${at}: off the screen`);
        if (d.at === 'card-foot' && words && (x.x0 < words.x - 0.5 || x.x1 > words.x + words.w + 0.5 || x.y0 < words.y - 0.5 || x.y1 > words.y + words.h + 0.5)) badBox.push(`${at}: card-foot but past the card`);
        // (an iPhone's pill is drawn PHONE_PILL_DRAWN wide, flush with the planner's rect's right edge: 18 px narrower than the planner's guess, the room the key takes beside it)
        const planned = barOf(vp).rect, drawn = layoutOf(vp.w, vp.h) === 'stack' ? { ...planned, x: planned.x + planned.w - PHONE_PILL_DRAWN, w: PHONE_PILL_DRAWN } : planned, bar = drawn;
        // (the credit line's row, under the pill on a phone and an upright iPad, is the key's floor: nothing of the key stands in it)
        if ((d.at === 'beside-pill' || d.at === 'above-pill') && x.y1 > vp.h - credRow(vp) + 0.5) badBox.push(`${at}: in the credit line's row`);
        if (x.x0 < bar.x + bar.w - 0.5 && x.x1 > bar.x + 0.5 && x.y0 < bar.y + bar.h - 0.5 && x.y1 > bar.y + 0.5) badBox.push(`${at}: over the nav pill`);
      }
    }
  }
  assert.ok(keys > 8000, `keys walked: ${keys}`);
  // The core twelve stand in their card on every screen. The other thirty carry the same pinned exceptions as the ratchet above (the five-dot and three-dot keys on a phone, Direction on an iPhone SE), and nothing else.
  const known = (r: string) => / (origin|firstpass|system) (dark|light) (iphone-se|iphone-15|iphone-max|ipad-mini): /.test(r) || / direction (dark|light) iphone-se: /.test(r);
  assert.deepEqual(outsideAt.filter((r) => (CORE as readonly string[]).includes(r.split('#')[0]!)), [], 'a core key stands outside its card');
  assert.deepEqual(outsideAt.filter((r) => !known(r)).slice(0, 12), [], `${outsideAt.length} of ${keys} keys stand outside their card, not all on the known list`);
  assert.deepEqual(badBox.slice(0, 12), [], `${badBox.length} core keys are off the screen, past their card or over the pill`);
});
