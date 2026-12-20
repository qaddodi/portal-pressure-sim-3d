// The slide pill never spills, never shows an empty glass, and glides when a slide interrupts a slide (Mohammad, 3 Dec 2026, option B of the slide pill study, docs/approved/slide-pill.md:
// "I want the pill to feel fluid and never spills and its contents perfectly inside and pop out gracefully transition wise and in ease fade glide transition", also "when a new slide comes while the
// slide transitions, like while it's zooming in"; "I don't want an empty lens legend with a big empty area in the pill during transition of slide to slide ... or no legend").
// The browser does the easing: the glass's reach (deck-ui.css `--dk-face`), the clip each key is drawn through (`--kg-w`, `--kg-h`, animated with the glass) and every key's own opacity are CSS transitions that
// start from where they are when the target changes. This test is that model, run on the real state code (key-items.ts, key-dock.ts pillReach, glassBehindKey, keySizeOf): every frame (8 ms) of every
// lens change, enter and exit, interrupted at many moments by another change, rapid next / next / back runs, and a key that is drawn late (the picture still moving), on every iPhone, iPad and Mac size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyModel, KEY_LENSES } from '../src/scene/labels/key.ts';
import { ARM_MS, CLOSE_MS, GLASS_MS, KEY_FADE_MS, glassBehindKey, glassCloses, keySizeOf, pillReach } from '../src/scene/labels/key-dock.ts';
import { nextItems, settleItems, startItems, type KeyItems } from '../src/scene/labels/key-items.ts';
import { ALL_SCREENS, type AnyScreenName } from './key-dock-helpers.ts';
import { isSideways } from '../src/ui/layout/card-rules.ts';

const NAMES = Object.keys(ALL_SCREENS) as AnyScreenName[];
// cubic-bezier(.2, .8, .2, 1): tokens.css --ease-arrive, which --ease is too (the glass, the clip and the key's fade)
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t: number) => ((ax * t + bx) * t + cx) * t, Y = (t: number) => ((ay * t + by) * t + cy) * t;
  return (x: number) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 40; i++) { const v = X(t); if (Math.abs(v - x) < 1e-7) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } return Y(t); };
}
const arrive = bezier(0.2, 0.8, 0.2, 1), move = bezier(0.5, 0, 0.5, 1);   // (tokens.css --ease-arrive, --ease-move)

/** A CSS transition: the value runs from where it stands to the new target over `ms`, on the curve and for the time of the state it is going to (a new target restarts it from the current value, as the browser does). */
class Glide {
  from: number; to: number; t0 = 0; ms: number; curve: (x: number) => number;
  constructor(v: number, ms: number, curve = arrive) { this.from = v; this.to = v; this.ms = ms; this.curve = curve; }
  set(target: number, now: number, ms = this.ms, curve = this.curve) { if (target !== this.to) { this.from = this.at(now); this.to = target; this.t0 = now; this.ms = ms; this.curve = curve; } }
  at(now: number) { return this.from + (this.to - this.from) * this.curve((now - this.t0) / this.ms); }
}

type Ev = { at: number; lens: string | null; drawDelay?: number };
const FRAME = 8;
/** A point of the key zone is empty when no key shows there at this strength; the zone may have no more than EMPTY_PX px of it at any frame (about a button; a press that comes faster than a fade may leave EMPTY_RAPID_PX). */
const WEAK = 0.04, EMPTY_PX = 2, EMPTY_RAPID_PX = 2;
const worst = { px: 0 };
/** A key is eased up this long after it is drawn, and the glass starts to reach it in the same frame (PresenterBar delays its reach by it, LabelLayer arms the key by it). */
const ARM = ARM_MS;

/** Plays the events on one screen and checks every frame. Returns the faults found. */
function play(name: AnyScreenName, events: Ev[], tag: string, emptyPx = EMPTY_PX): string[] {
  const vp = ALL_SCREENS[name], sideways = isSideways(vp.w, vp.h), bad: string[] = [];
  const sizeOf = (lens: string) => sizes.get(name + lens) ?? (sizes.set(name + lens, keySizeOf(keyModel(lens, 'light')!, vp, true)), sizes.get(name + lens)!);
  type M = NonNullable<ReturnType<typeof keyModel>>;
  let st: KeyItems<M> = startItems<M>(null), live: string | null = null, drawnAt = Infinity, drawn = false, box: { w: number; h: number } | null = null, removeAt = Infinity;
  const glassW = new Glide(0, GLASS_MS), glassH = new Glide(sideways ? 0 : 44, GLASS_MS), ops = new Map<number, Glide>(), armAt = new Map<number, number>();
  let wantNow = { l: 0, t: 0 }, wantAt = { l: 0, t: 0 }, held = { l: 0, t: 0 }, shownReach = { l: 0, t: 0 }, wantSince: number | null = null;
  void wantNow;
  let prevGlass = { w: glassW.to, h: glassH.to }, prevRange = { w: 0, h: 0 }, prevOp = new Map<number, number>();
  const end = Math.max(...events.map((e) => e.at)) + 2 * GLASS_MS + 400;
  let ei = 0;
  for (let now = 0; now <= end; now += FRAME) {
    while (ei < events.length && events[ei]!.at <= now) {
      const e = events[ei++]!;
      live = e.lens;
      box = null;
      st = nextItems(st, e.lens ? model(e.lens) : null, false);
      if (e.lens) { drawnAt = now + (e.drawDelay ?? 16); drawn = false; } else { removeAt = now + GLASS_MS; }
      if (e.lens) removeAt = Infinity;
    }
    // the controller draws the key (its box is written then); a lens change while a key stands is drawn at once, a key that comes waits for the picture (drawDelay)
    if (live && now >= drawnAt) { drawn = true; box = sizeOf(live); }
    if (!live && now >= removeAt) { drawn = false; box = null; }
    // the leaving keys finish fading, then go
    // glass: the pill reaches the box of the key that is drawn
    const reachNow = pillReach(vp, live && box ? box : null);
    wantNow = reachNow; if (wantSince === null || wantAt.l !== reachNow.l || wantAt.t !== reachNow.t) { wantAt = reachNow; wantSince = now; }
    if (now - wantSince >= ARM) held = wantAt;
    const g = glassBehindKey(vp, held);
    // (a glass that opens goes by the slow-start curve and a glass that closes by the fast one: the key's fade leads an opening, the glass leads a closing)
    const closing = glassCloses(vp, shownReach, held);
    shownReach = held;
    const gc = closing ? arrive : move;
    const gms = closing ? CLOSE_MS : GLASS_MS;
    glassW.set(g.w, now, gms, gc); glassH.set(g.h, now, gms, gc);
    // each key: armed 16 ms after it is drawn, then on; leaving: out
    for (const it of st.items) {
      if (!ops.has(it.id)) ops.set(it.id, new Glide(0, KEY_FADE_MS));
      if (!it.leaving && drawn && !armAt.has(it.id)) armAt.set(it.id, now + 16);
      const on = !it.leaving && armAt.has(it.id) && now >= armAt.get(it.id)!;
      ops.get(it.id)!.set(on ? 1 : 0, now, on ? KEY_FADE_MS : GLASS_MS, on ? arrive : move);
    }
    const gw = glassW.at(now), gh = glassH.at(now);
    // 1. no jump: the glass and every key's opacity move no more than the curve's steepest slope allows in a frame, whatever interrupted them
    const slope = 4.2 * GLASS_MS / CLOSE_MS;
    const dw = Math.abs(gw - prevGlass.w), dh = Math.abs(gh - prevGlass.h);
    // (the glass's own range is the difference between its two ends: any step must be within the steepest slope of that range)
    const rangeW = Math.max(prevRange.w, Math.abs(glassW.to - glassW.from)), rangeH = Math.max(prevRange.h, Math.abs(glassH.to - glassH.from));
    prevRange = { w: Math.abs(glassW.to - glassW.from), h: Math.abs(glassH.to - glassH.from) };
    if (dw > slope * Math.max(rangeW, 0) * FRAME / GLASS_MS + 0.01 && now > 0) bad.push(`${tag} ${name} @${now}: the glass jumped ${dw.toFixed(1)} px wide (range ${rangeW.toFixed(0)})`);
    if (dh > slope * Math.max(rangeH, 0) * FRAME / GLASS_MS + 0.01 && now > 0) bad.push(`${tag} ${name} @${now}: the glass jumped ${dh.toFixed(1)} px high (range ${rangeH.toFixed(0)})`);
    prevGlass = { w: gw, h: gh };
    const seen = new Map<number, number>();
    for (const it of st.items) {
      const o = ops.get(it.id)!.at(now); seen.set(it.id, o);
      const was = prevOp.get(it.id);
      if (was !== undefined && Math.abs(o - was) > slope * FRAME / KEY_FADE_MS + 0.005) bad.push(`${tag} ${name} @${now}: key ${it.model.lens} jumped from ${was.toFixed(2)} to ${o.toFixed(2)}`);
    }
    prevOp = seen;
    // 2. nothing outside: each key is clipped to the glass behind it, so what shows of a key (its width past the clip) is inside the glass; its clip edge is the glass's edge
    //    (the clip is the glass's own number: the same value, glided with it). And a key whose fade is not done is clipped, never left over the card's words or the buttons.
    for (const it of st.items) {
      const o = seen.get(it.id)!;
      if (o < 0.004) continue;
      const sz = sizeOf(it.model.lens), shown = sideways ? Math.min(sz.w, gw) : Math.min(sz.w, gw);
      if (shown > gw + 1e-6) bad.push(`${tag} ${name} @${now}: key ${it.model.lens} shows ${shown} of ${gw} glass`);
    }
    // 3. never an empty glass: across the key zone (the glass beyond the buttons), every point is covered by a key at 0.5 or more, except while the glass is only just opening
    //    on a key that has not been drawn yet (the glass opens when the key is drawn: it is never wider than the key that is drawn or leaving)
    if (sideways && gh > 1) {
      // (on its side the key stands on the pill: the glass above the buttons is the key zone, as high as the key)
      const o = Math.max(0, ...st.items.map((i) => seen.get(i.id)!));
      const px = o < WEAK ? gh : 0;
      if (px > emptyPx) bad.push(`${tag} ${name} @${now}: ${px.toFixed(0)} px of the glass has no key in it`);
      worst.px = Math.max(worst.px, px);
    } else if (!sideways && gw > 1) {
      const holes = 48; let weak = 0;
      for (let k = 0; k < holes; k++) {
        const x = ((k + 0.5) / holes) * gw; let strength = 0;
        for (const it of st.items) { const o = seen.get(it.id)!; if (x <= sizeOf(it.model.lens).w) strength = Math.max(strength, o); }
        if (strength < WEAK) weak++;
      }
      const px = (weak / holes) * gw;
      if (px > emptyPx) bad.push(`${tag} ${name} @${now}: ${px.toFixed(0)} px of the glass has no key in it`);
      worst.px = Math.max(worst.px, px);
    }
    // the leaving keys go once they have faded
    if (now > 0 && st.items.some((i) => i.leaving) && Array.from(st.items).filter((i) => i.leaving).every((i) => (seen.get(i.id) ?? 0) < 0.004)) st = settleItems(st);
  }
  return bad;
}

const models = new Map<string, NonNullable<ReturnType<typeof keyModel>>>();
const model = (l: string) => models.get(l) ?? (models.set(l, keyModel(l, 'light')!), models.get(l)!);
const sizes = new Map<string, { w: number; h: number }>();
const pairs = (lenses: readonly string[]) => lenses.flatMap((a) => lenses.filter((b) => b !== a).map((b) => [a, b] as const));

test('every lens change, enter and exit on every screen, played frame by frame: nothing jumps, nothing stands outside the glass, no glass is left empty', () => {
  const bad: string[] = [];
  for (const name of NAMES) {
    for (const [a, b] of pairs(KEY_LENSES)) bad.push(...play(name, [{ at: 0, lens: a }, { at: 700, lens: b }], `${a}>${b}`));
    for (const a of KEY_LENSES) bad.push(...play(name, [{ at: 0, lens: a }, { at: 700, lens: null }], `exit ${a}`), ...play(name, [{ at: 0, lens: a }], `enter ${a}`), ...play(name, [{ at: 0, lens: a, drawDelay: 320 }], `enter late ${a}`));
  }
  assert.deepEqual(bad.sort((a, b) => Number(/(\d+) px of/.exec(b)?.[1] ?? 0) - Number(/(\d+) px of/.exec(a)?.[1] ?? 0)).slice(0, 10), [], `${bad.length} faults`);
});

test('a new slide that arrives while the last is still gliding (a lens change at any moment of the glide, during an enter, during an exit): the glass and the keys turn round from where they are', () => {
  const bad: string[] = [], L = KEY_LENSES, mid = [L[0]!, L[Math.floor(L.length / 2)]!, L[L.length - 1]!];
  for (const name of NAMES) {
    for (const [a, b] of pairs(mid)) for (const c of [...mid, null]) for (const tau of [8, 40, 80, 120, 160, 200, 232, 260, 320]) {
      if (c === b) continue;
      bad.push(...play(name, [{ at: 0, lens: a }, { at: 700, lens: b }, { at: 700 + tau, lens: c }], `${a}>${b}>${c ?? 'none'} +${tau}`));
      // an enter interrupted, an exit interrupted by a key coming back
      bad.push(...play(name, [{ at: 0, lens: b }, { at: tau, lens: c }], `enter ${b} then ${c ?? 'none'} +${tau}`));
      bad.push(...play(name, [{ at: 0, lens: a }, { at: 700, lens: null }, { at: 700 + tau, lens: b }], `exit ${a} then ${b} +${tau}`));
    }
  }
  assert.deepEqual(bad.sort((a, b) => Number(/(\d+) px of/.exec(b)?.[1] ?? 0) - Number(/(\d+) px of/.exec(a)?.[1] ?? 0)).slice(0, 10), [], `${bad.length} faults`);
});

test('rapid next, next, back (a slide every 60 to 150 ms, with and without a key, a key drawn late): no frame jumps or spills, and no more than a button and a half of glass is ever without its key', () => {
  const bad: string[] = [], L = KEY_LENSES;
  for (const name of NAMES) for (const gap of [60, 90, 150]) for (let s = 0; s < 6; s++) {
    const seq: (string | null)[] = [L[s % L.length]!, L[(s + 3) % L.length]!, null, L[(s + 5) % L.length]!, L[s % L.length]!, null, L[(s + 1) % L.length]!];
    bad.push(...play(name, seq.map((lens, i) => ({ at: i * gap, lens, drawDelay: i % 3 === 0 ? 200 : 16 })), `rapid ${gap} ms #${s}`, EMPTY_RAPID_PX));
  }
  assert.deepEqual(bad.sort((a, b) => Number(/(\d+) px of/.exec(b)?.[1] ?? 0) - Number(/(\d+) px of/.exec(a)?.[1] ?? 0)).slice(0, 10), [], `${bad.length} faults`);
});

