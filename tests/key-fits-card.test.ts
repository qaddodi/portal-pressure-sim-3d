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
import { dockKey, keyFontPx, type Dock } from '../src/scene/labels/key-dock.ts';
import { keyModel, keyLeans, KEY_LENSES, keyNameShown, type KeyModel } from '../src/scene/labels/key.ts';
import { planLayout } from '../src/ui/layout/plan.ts';
import { layoutOf, isSideways } from '../src/ui/layout/rules2d.ts';
import { LABEL_NAMES } from '../src/scene/labels/names.copied.ts';

const S = (top = 0, right = 0, bottom = 0, left = 0) => ({ top, right, bottom, left });
const SCREENS = {
  'iphone-se': { w: 375, h: 667, safe: S(20) }, 'iphone-15': { w: 393, h: 852, safe: S(59, 0, 34) }, 'iphone-max': { w: 430, h: 932, safe: S(59, 0, 34) },
  'ipad-mini': { w: 744, h: 1133, safe: S(24, 0, 20) }, 'ipad-portrait': { w: 820, h: 1180, safe: S(24, 0, 20) },
  'ipad-landscape': { w: 1180, h: 820, safe: S(24, 0, 20) }, mac: { w: 1440, h: 900, safe: S() }, 'mac-small': { w: 1280, h: 720, safe: S() },
  'iphone-landscape': { w: 852, h: 393, safe: S(0, 59, 21, 59) },
} as const;
const K = LABEL_NAMES.LABEL_STYLE.KEY;

// One line's width in px, from the key's own sizes (em of its type size) and a character width of .44 em, fitted to two phone captures (Velocity 186 px, Direction 225 px, both 12 px type).
const CH = 0.44;
type Form = 'full' | 'short' | 'unit' | 'bare';
function width(m: KeyModel, fs: number, form: Form, controls: string[] = []): { w: number; h: number } {
  const t = m.scale ? K.GRAD : K.TYPE, named = keyNameShown(m.name, controls), grad = !!m.scale;
  const gap = t.gap * fs, text = (s: string) => s.length * CH * fs;
  const parts: number[] = [];
  const head = form === 'bare' ? 0 : (named ? text(m.name) : 0) + (m.unit && form !== 'unit' ? (named ? 0.4 * fs : 0) + text(m.unit) : 0);
  if (head > 0) parts.push(head + 0.1 * fs);
  if (m.swatches) {
    const useShort = form === 'short' || form === 'bare';
    parts.push(m.swatches.reduce((a, s, i) => a + (i ? 0.55 * fs : 0) + (K.SWATCH.w + 0.35) * fs + text(useShort && s.short ? s.short : s.label), 0));
  } else parts.push(K.BAR.w * fs);
  const w = grad ? Math.max(...parts) : parts.reduce((a, p, i) => a + p + (i ? gap : 0), 0);
  return { w: Math.ceil(w + 2 * t.padX), h: Math.ceil(fs * K.TYPE.line + (t.padTop + t.padBottom) * fs) };
}

function dockOf(name: keyof typeof SCREENS, lens: string, look: 'dark' | 'light', lean: boolean, controls: string[] = []): { d: Dock; vp: (typeof SCREENS)[typeof name] } {
  const vp = SCREENS[name], m = keyModel(lens, look)!, fs = keyFontPx(vp, !!m.scale), side = isSideways(vp.w, vp.h);
  const words = side ? null : planLayout(vp, [{ id: 'teach' as const, slot: 'words' as const, h: 300 }], 'words').cards.find((c) => c.slot === 'words')?.rect ?? null;
  const hasShort = !!m.swatches?.some((s) => s.short), lns = keyLeans(m);
  const d = dockKey({
    vp, words, natural: width(m, fs, 'full', controls), short: hasShort ? width(m, fs, 'short', controls) : null,
    ...(lean ? { lean: { unit: lns.unit ? width(m, fs, 'unit', controls) : null, bare: lns.bare ? width(m, fs, 'bare', controls) : null }, leanShort: hasShort } : {}),
  });
  return { d, vp };
}
const outside = (d: Dock, vp: { w: number; h: number }) => (layoutOf(vp.w, vp.h) === 'stack' || layoutOf(vp.w, vp.h) === 'tab' ? d.at === 'above-pill' : !isSideways(vp.w, vp.h) && d.at === 'over-pill');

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
  // what still stands outside, pinned (a ratchet: it only shrinks): the five-dot and three-dot keys (Origin, First pass, System) on a phone or a small iPad where the data card does not hold them, and the ramp keys' two-row form on a
  // 1280 x 720 window, whose card padding (24 px) is thinner than the key (23 px) and its gap. Every ramp and swatch key on every other screen stands in the card.
  const known = (r: string) => /^(iphone-se|iphone-15|iphone-max|ipad-mini) \w+ (origin|firstpass|system)$/.test(r) || /^iphone-se \w+ direction$/.test(r) || /^mac-small \w+ (pressure|flow|heat|drop|delta|oxygen|since)$/.test(r);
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
