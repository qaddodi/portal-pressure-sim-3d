// The beat card of a slide when the HVPG is withheld (a stent is in, the hepatic vein is blocked, or the case keeps it back; hidden.ts trueHVPG). Over time used to stand in for it; it left the Tests
// card (2 Dec), so the card itself leaves the HVPG out: no wedged or free line, no gap, no caliper, no number of theirs and no word of theirs on the frame or in its label, at every card size, with
// and without a "before" state or the strip, and the header (beat-hero.ts) says what stands in its place. One rule for every reason the HVPG is hidden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SampleFeed, CHANNELS } from '../src/ui/tests/feed.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { beatFrame } from '../src/ui/tests/slide/beat-frame.ts';
import { beatHero } from '../src/ui/tests/slide/beat-hero.ts';
import { hiddenOf } from '../src/ui/tests/hidden.ts';
import { NOT_MEASURABLE, PSG } from '../src/engine/hv-flag.ts';

function recorded(secs: number): SampleFeed {
  const f = new SampleFeed(), o: Record<string, number[]> = { t: [] };
  for (const k of CHANNELS) o[k] = [];
  const lv: Record<string, number> = { whvp: 20, RHV: 8, CONF: 21, hvpg: 12 };
  for (let i = 0; i < secs * 100; i++) {
    const t = i / 100, ph = (t / 0.8) % 1, b = Math.sin(2 * Math.PI * ph);
    o.t!.push(t); o.ph!.push(ph);
    for (const k of CHANNELS) if (k !== 'ph') o[k]!.push(k in lv ? lv[k]! + (k === 'hvpg' ? 0 : b) : 0);
  }
  f.adopt({ jump: false, samples: o } as never);
  return f;
}
const rec = (f: SampleFeed) => ({ t: f.t, ch: f.ch, beats: f.beat.times });
const NOW = { whvp: 20, fhvp: 8, pv: 21, hr: 72, hvpg: 12 };
const BEFORE = { r: { whvp: 26, fhvp: 8, pv: 30, hr: 90, hvpg: 18 }, label: 'before' };
const pal = paletteOf('light');
const SIZES: [number, number][] = [[356, 223], [300, 200], [260, 180], [700, 300], [1000, 360]];

test('withheld, the beat card has no wedged or free line, no gap, no caliper and no word or number of the HVPG, at every size', () => {
  const f = recorded(30);
  for (const [w, h] of SIZES) for (const ekg of [true, false]) for (const before of [null, BEFORE]) for (const headed of [true, false]) {
    const tag = `${w}x${h} ekg ${ekg} before ${!!before} headed ${headed}`;
    const { frame, hvpg } = beatFrame({ rec: rec(f) as never, head: 20, now: NOW, before, ekg, noPv: false, noHvpg: true, headed }, { w, h, pal });
    assert.ok(Number.isNaN(hvpg), `${tag}: the card hands back no HVPG`);
    const words = frame.shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s);
    assert.ok(!words.some((t) => /HVPG|WHVP|FHVP|Wedged|Free/i.test(t)), `${tag}: words ${words.join('|')}`);
    assert.doesNotMatch(frame.label, /HVPG|wedged|free/i, `${tag}: the label`);
    const keys = frame.shapes.map((s) => String((s as { key?: string }).key ?? ''));
    assert.ok(!frame.shapes.some((s) => s.k === 'band'), `${tag}: no gap shaded`);
    assert.ok(!keys.some((k) => /^(wedge|free|cal-|was-|sw-WHVP|sw-FHVP|hvpg-gap|gap-label|nm-WHVP|nm-FHVP|v-WHVP|v-FHVP|top-hv)/.test(k)), `${tag}: ${keys.filter((k) => /wedge|free|cal-|was-|WHVP|FHVP|hv/.test(k)).join(',')}`);
    assert.ok(keys.some((k) => k.startsWith('pv-0') || k === 'pv-0' || k.startsWith('pv')), `${tag}: the portal vein still draws`);
  }
});

test('with the HVPG shown, the same card still draws the gap and the wedged and free lines (the rule leaves the open card as it was)', () => {
  const f = recorded(30);
  const { frame } = beatFrame({ rec: rec(f) as never, head: 20, now: NOW, before: null, ekg: true, noPv: false, headed: true }, { w: 356, h: 223, pal });
  const keys = frame.shapes.map((s) => String((s as { key?: string }).key ?? ''));
  assert.ok(frame.shapes.some((s) => s.k === 'band'), 'the gap is shaded');
  assert.ok(keys.some((k) => k.startsWith('wedge')) && keys.some((k) => k.startsWith('free')) && keys.some((k) => k.startsWith('cal-')));
  assert.match(frame.label, /HVPG 12\.0/);
});

test('the header says what stands in the HVPG\'s place, for every reason it is withheld', () => {
  const stented = hiddenOf({ params: { tips: { on: true } } }), blocked = hiddenOf({ params: { hvBlocked: true } as never, presenting: true }), kept = new Set(['trueHVPG']);
  const s = beatHero(8, 14.5, stented);
  assert.ok(s.withheld); assert.deepEqual([s.hero.k, s.hero.num, s.hero.word], [PSG.short, '14.5', PSG.over]);
  assert.equal(beatHero(8, 7, stented).hero.word, PSG.ok);
  assert.equal(beatHero(8, null, stented).hero.num, '—');
  if (blocked?.has('hvBlocked')) { const b = beatHero(8, 14.5, blocked); assert.ok(b.withheld); assert.deepEqual([b.hero.k, b.hero.num, b.hero.word], ['HVPG', '—', NOT_MEASURABLE]); }
  const k = beatHero(8, 14.5, kept);
  assert.ok(k.withheld); assert.deepEqual([k.hero.k, k.hero.num, k.hero.word], ['HVPG', '—', 'Not measured']);
  assert.deepEqual([beatHero(8, 14.5, kept, 9.2).hero.num, beatHero(8, 14.5, kept, 9.2).hero.word], ['9.2', 'Measured']);
  const open = beatHero(11.04, 5, null);
  assert.ok(!open.withheld); assert.deepEqual([open.hero.k, open.hero.num, open.hero.sev], ['HVPG', '11.0', 'danger']);
  assert.equal(beatHero(NaN, null, null).hero.num, '—');
});
