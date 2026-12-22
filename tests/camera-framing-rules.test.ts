// The framing rules (docs/approved/framing-rules.md), swept over every slide of every talk on a Mac, an iPad and an iPhone, card up (the camera's room as tests/camera-slide-paths.test.ts has it).
// F3: every station a slide labels stands 40 px or more inside the free room, whatever the device. Node only, no browser: the room solver and the station dots are pure numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf, viewAt } from '../src/ui/deck/presenter-machine.ts';
import { FOV, SHOTS, type KeepPoint, type Shot } from '../src/scene/camera/shots.ts';
import { effectiveDistance, KEEP_DEPTH, KEEP_PX } from '../src/scene/camera/room.ts';
import { stationDot, WIDE_ROUTES } from '../src/decks/hp/cams.ts';
import { loadSource } from '../src/decks/source.ts';

// (the screens and the room the cards leave: the planner's own room for a slide, ui/layout/plan.ts planLayout, never a typed room)
import { parseLine, plainLine } from '../src/ui/text/line.ts';
import { typeFor } from '../src/ui/layout/device.ts';
import { planLayout, widthOf, credRow, figureAspect, type CardId } from '../src/ui/layout/plan.ts';
import { cardPad } from '../src/ui/layout/card-rules.ts';
import { sentences, pageOf } from '../src/ui/cards/pages.ts';

const ROOM_SCREENS = [
  { name: 'iPhone upright', w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  { name: 'iPhone sideways', w: 874, h: 402, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
  { name: 'iPhone Max upright', w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  { name: 'iPhone Max sideways', w: 956, h: 440, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
  { name: 'iPad upright', w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'iPad sideways', w: 1180, h: 820, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'Mac', w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  // (C-09, Q5 "all four": the iPad mini and the iPad Pro 13 both ways, a 13-inch Mac and a 16-inch Mac; the 1280 Mac and the iPad mini on its side switch layout class)
  { name: 'iPad mini upright', w: 744, h: 1133, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'iPad mini sideways', w: 1133, h: 744, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'iPad Pro 13 upright', w: 1032, h: 1376, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'iPad Pro 13 sideways', w: 1376, h: 1032, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'Mac 1280', w: 1280, h: 800, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  { name: 'Mac 1728', w: 1728, h: 1117, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
] as const;
const estLines = (text: string, px: number, width: number, em: number) => Math.max(1, Math.ceil((text.length * px * em * 1.08) / width));
const DATA_H = 240;   // (the instrument card's height stands in as 240 px: the estimate ipad-credit-row-heights.test.ts uses)
type Teach = { title: string; line: string; eq?: unknown };
/** The words card's height at a number of pages, by ui-fit-estimate.test.ts's character count (a title is never over two lines: title-two-lines.test.ts). */
function wordsH(s: Teach, vp: (typeof ROOM_SCREENS)[number], pair: boolean, pages: number): number {
  const t = typeFor(vp.w, vp.h), pad = cardPad(vp.w, vp.h), inner = widthOf(vp, pair, 0) - 2 * pad.x - 2, list = sentences(s.line);
  const plain = (m: string) => plainLine(parseLine(m), () => 11.6);
  const chars = Math.max(...Array.from({ length: Math.min(pages, Math.max(list.length, 1)) }, (_, p) => plain(pageOf(list, pages, p).join(' ')).length));
  return Math.ceil(2 * pad.y + 2 + (pages > 1 ? t.kicker + 10 : 0) + Math.min(2, estLines(s.title, t.slideTitle, inner, 0.5)) * t.slideTitle * t.slideTitleLead + 2 + (s.eq ? 10 + t.body * 1.2 + 12 : 10) + estLines('x'.repeat(chars), t.body, inner, 0.54) * t.body * t.bodyLead + 50 + credRow(vp));
}
/** The room the cards leave the figure for one teaching slide on a screen, or null when no estimate fits (the card pages itself further than the estimate counts). */
export function roomOfSlide(s: Teach, hasData: boolean, vp: (typeof ROOM_SCREENS)[number], dock: boolean, shot?: Shot): { w: number; h: number } | null {
  const maxPages = Math.max(1, sentences(s.line).length);
  for (let pages = 1; pages <= maxPages; pages++) {
    const needs = [{ id: 'teach' as CardId, slot: 'words' as const, h: wordsH(s, vp, hasData, pages) }, ...(hasData ? [{ id: 'ladder' as CardId, slot: 'data' as const, h: DATA_H }] : [])];
    // (the room is chosen for the shot's own shape, as CardLayer does: camera audit D2)
    const plan = planLayout(vp, needs, 'words', 0, dock && hasData, figureAspect('body', vp, shot));
    if (!plan.overflow.length) return { w: plan.free.w, h: plan.free.h };
  }
  return null;
}

/** A usual teaching slide (a short title, two sentences): the card whose room the whole-talk sweeps below judge on each screen (C-09: the rooms come from the planner, not typed). */
const USUAL: Teach = { title: 'Where the pressure rises', line: 'The portal vein carries blood from the gut to the liver. A block in its way raises the pressure behind it, and the veins round the stomach widen.' };
export const DEVICES = ROOM_SCREENS.map((vp) => ({ name: vp.name, w: vp.w, h: vp.h, room: roomOfSlide(USUAL, false, vp, false)! }));
const TAN = Math.tan((FOV * Math.PI) / 360);
export const MIN_STATION_PX = KEEP_PX;

/** Pixels per scene unit the room solver gives a shot on a device, and the room's visible half extents round the shot's aim. */
export function scaleOn(shot: Shot, dv: { w: number; h: number; room: { w: number; h: number } }): { pxu: number; vx: number; vy: number } {
  const d = effectiveDistance(shot, dv.room, dv.h, dv.w);
  const pxu = dv.h / (2 * TAN) / d;
  return { pxu, vx: dv.room.w / 2 / pxu, vy: dv.room.h / 2 / pxu };
}
/** How far (px) inside the room's edge a point of the figure stands under a shot (negative: outside): the exact pinhole projection through the shot's own turn, at the point's own depth (C-04,
 *  C-17; a point with no depth stands at room.ts KEEP_DEPTH), so a turned shot is judged as it is drawn. */
export function marginPx(shot: Shot, p: KeepPoint, dv: { w: number; h: number; room: { w: number; h: number } }): number {
  return tiltedMarginPx(shot, p, dv, 0, 0);
}
const decks = await Promise.all((UI.decks as readonly { id: string }[]).map(async (d) => [d.id, (await loadBuiltin(d.id))!] as const));

/** Every body view a talk shows (each slide and each of its beats) with the stations it labels. */
export function bodyViews(deck: Parameters<typeof stopsOf>[0]): { at: string; shot: Shot; labels: string[]; data: boolean }[] {
  const stops = stopsOf(deck), out: { at: string; shot: Shot; labels: string[]; data: boolean }[] = [];
  stops.forEach((s, i) => {
    if (s.kind !== 'slide') return;
    for (let b = 0; b <= (s.slide.beats?.length ?? 0) + 1; b++) {
      const v = viewAt(stops, { stop: i, beat: b });
      if (v.slide !== s.slide && !v.scene) continue;
      if (v.scene && v.scene.view !== 'body') continue;
      const shot = typeof v.shot === 'string' ? SHOTS[v.shot as keyof typeof SHOTS] : v.shot;
      out.push({ at: `${deck.id}/${s.slide.id}${b ? '#' + b : ''}`, shot, labels: v.scene?.labels ?? [], data: !!v.data });
    }
  });
  return out;
}

test('F3: every station a slide labels stands 40 px or more inside the free room on a Mac, an iPad and an iPhone', () => {
  let checked = 0;
  const bad: string[] = [];
  for (const [, deck] of decks) for (const v of bodyViews(deck)) for (const id of v.labels) {
    const p = stationDot(id);
    if (!p) continue;
    for (const dv of DEVICES) { checked++; const m = marginPx(v.shot, p, dv); if (m < MIN_STATION_PX - 0.5) bad.push(`${v.at} ${id} ${dv.name} ${m.toFixed(0)} px`); }
  }
  assert.ok(checked > 300, `the sweep covered the labels (${checked})`);
  assert.deepEqual(bad, []);
});

// ---- F1: a slide framed on its subject (cams.ts FRAME_FIXES) ----
import { HP_DECKS, loadHpDeck } from '../src/decks/hp/index.ts';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { RW_IDS, RW_LOADERS } from '../src/decks/rw/kit/index.ts';
import { FRAME_FIXES } from '../src/decks/hp/cams.ts';
import { boxOfNames, PLACED_ORGAN_BOX } from '../src/scene/anatomy/source.ts';

async function copiedSlide(deck: string, slide: string): Promise<{ cam?: unknown } | undefined> {
  const hp = HP_DECKS.some((d) => d.id === deck), ag = (AG_IDS as readonly string[]).includes(deck), rw = (RW_IDS as readonly string[]).includes(deck);
  const c = hp ? await loadHpDeck(deck) : ag ? await loadAgDeck(deck as never) : rw ? await loadSource(deck as never) : null;
  return (c as unknown as { slides: { id: string; cam?: unknown }[] } | null)?.slides.find((s) => s.id === slide);
}
const shotOfSlide = (deck: string, slide: string): Shot => {
  const d = decks.find(([id]) => id === deck)![1];
  return d.slides.find((s) => s.id === slide)!.scene!.shot;
};

test('F1: each frame fix replaces the camera it says it does (a re-copy that moves the camera is noticed), and the slide plays the fix', async () => {
  for (const [key, fix] of Object.entries(FRAME_FIXES)) {
    const [deck, slide] = key.split('/') as [string, string];
    const s = await copiedSlide(deck, slide);
    assert.ok(s, `${key}: the slide exists`);
    assert.equal(s!.cam, fix.was, `${key}: the copied camera is ${String(fix.was)}`);
    const shot = shotOfSlide(deck, slide);
    assert.ok(shot.half[0] >= fix.floor && shot.half[1] >= fix.floor, `${key}: never tighter than its floor ${fix.floor}`);
  }
});

test('F1: the Budd-Chiari frame holds the hepatic veins and the caudate lobe whole, 12 px inside the room on every device; the stent slides hold the stent and the left portal vein', () => {
  const caudate = PLACED_ORGAN_BOX.caudate!, hv = boxOfNames(['RHV_IVC', 'RHV_IVC_1', 'MHV_IVC', 'LHV_IVC']).box!, stent = boxOfNames(['TIPS']).box!, lpv = boxOfNames(['PVH_L', 'PVH_L_1']).box!;
  const corners = (b: readonly number[]): [number, number][] => [[b[0]!, b[1]!], [b[3]!, b[1]!], [b[0]!, b[4]!], [b[3]!, b[4]!]];
  const need = (what: string, shot: Shot, b: readonly number[]) => { for (const dv of DEVICES) for (const p of corners(b)) assert.ok(marginPx(shot, p, dv) >= 12, `${what} ${dv.name} ${marginPx(shot, p, dv).toFixed(0)} px`); };
  for (const s of ['dx', 'cause', 'ladder', 'anticoag', 'agent', 'response', 'hcc']) { const shot = shotOfSlide('budd-chiari', s); need(`budd-chiari/${s} caudate`, shot, caudate); need(`budd-chiari/${s} hepatic veins`, shot, hv); }
  for (const [d, s] of [['doppler', 'a5'], ['tips-doppler', 'left'], ['tips-doppler', 'warn']] as const) { const shot = shotOfSlide(d, s); need(`${d}/${s} stent`, shot, stent); need(`${d}/${s} left portal vein`, shot, lpv); }
});

// ---- F5: not too close ----
import { CLOSE_UPS, CONTEXT_FLOOR } from '../src/decks/hp/cams.ts';
const VEIN_UNITS = 0.08;   // a vein's width in scene units (radius 0.04)

test('F5: no frame is tighter than the context floor and no vein is wider than a sixth of the room\'s short side, except the declared close-ups; and each close-up still needs its place', () => {
  const need = new Set<string>(), bad: string[] = [];
  for (const [, deck] of decks) for (const v of bodyViews(deck)) {
    const slide = v.at.replace(/#\d+$/, '');
    const under = Math.max(v.shot.half[0], v.shot.half[1]) < CONTEXT_FLOOR - 1e-9;
    const over = DEVICES.some((dv) => VEIN_UNITS * scaleOn(v.shot, dv).pxu > Math.min(dv.room.w, dv.room.h) / 6);
    if (under || over) { if (CLOSE_UPS.includes(slide)) need.add(slide); else bad.push(`${v.at}${under ? ' under the floor' : ''}${over ? ' vein over the cap' : ''}`); }
  }
  assert.deepEqual(bad, [], 'an undeclared close-up');
  assert.deepEqual([...need].sort(), [...CLOSE_UPS].sort(), 'every declared close-up is one');
});

// ---- S9: the Circuit ----
import { circuitBoxShot, circuitShot, ART_CIRC } from '../src/scene/circuit/shots.ts';
import { MAP_K } from '../src/scene/circuit/map.ts';

test('S9: every Circuit view fills 90 % or more of the limiting side of the free room on a Mac, an iPad and an iPhone (the map stands upright on a phone), never closer than its kMax allows, and never stopped by the nearest distance', () => {
  const slidesSeen = new Set<string>();
  for (const [, deck] of decks) {
    const stops = stopsOf(deck);
    stops.forEach((s, i) => {
      if (s.kind !== 'slide') return;
      for (let b = 0; b <= (s.slide.beats?.length ?? 0) + 1; b++) {
        const sc = viewAt(stops, { stop: i, beat: b }).scene;
        if (sc?.view !== 'circuit') continue;
        slidesSeen.add(`${deck.id}/${s.slide.id}`);
        for (const dv of DEVICES) {
          const upright = dv.w < dv.h * 0.95;
          const shot: Shot = sc.circuit?.box ? circuitBoxShot(sc.circuit.box, upright, sc.circuit.kMax ?? null) : circuitShot(upright);
          const d = effectiveDistance(shot, dv.room, dv.h, dv.w), pxu = dv.h / (2 * TAN) / d;
          const fill = Math.max((shot.half[0] * 2 * pxu) / dv.room.w, (shot.half[1] * 2 * pxu) / dv.room.h);
          assert.ok(fill >= 0.9 && fill <= 0.93, `${deck.id}/${s.slide.id} ${dv.name}: fills ${(fill * 100).toFixed(0)} % of its limiting side`);
          assert.ok(d > shot.r, `${deck.id}/${s.slide.id} ${dv.name}: the room decides, not the nearest distance`);
          if (sc.circuit?.kMax) {   // (never more than kMax times the whole map's fit)
            const whole = circuitShot(upright), dw = effectiveDistance(whole, dv.room, dv.h, dv.w);
            assert.ok(d >= dw / sc.circuit.kMax - 1e-6, `${deck.id}/${s.slide.id} ${dv.name}: closer than kMax ${sc.circuit.kMax}`);
          }
        }
      }
    });
  }
  assert.equal(slidesSeen.size, 9, 'the nine Circuit slides');
  assert.ok(ART_CIRC[2] > ART_CIRC[0] && MAP_K > 0);
});

// ---- F6 and S12: readable, and overviews only for orientation ----
import { camPlan } from '../src/decks/hp/cams.ts';

test('F6: any frame that is not the whole-figure overview draws a vein 8 px wide or more on a phone upright and 10 px or more on an iPad and a Mac (the whole-figure overview is exempt)', () => {
  const whole = (camPlan('fit') as { shot: Shot }).shot.half;
  const bad: string[] = [];
  for (const [, deck] of decks) for (const v of bodyViews(deck)) {
    const isWhole = Math.abs(v.shot.half[0] - whole[0]) < 1e-9 && Math.abs(v.shot.half[1] - whole[1]) < 1e-9;
    if (isWhole) continue;
    for (const dv of DEVICES) { const px = VEIN_UNITS * scaleOn(v.shot, dv).pxu; if (px < (dv.name.startsWith('iPhone') ? 8 : 10)) bad.push(`${v.at} ${dv.name} ${px.toFixed(1)} px`); }
  }
  assert.deepEqual(bad, []);
});

test('S12 with an instrument up: a slide that names three stations or more while a data card stands is framed on them, not on the whole figure (on a phone the cards leave a band of 243 px and the names cross)', () => {
  const whole = (camPlan('fit') as { shot: Shot }).shot.half, bad: string[] = [];
  for (const [, deck] of decks) for (const v of bodyViews(deck)) {
    const named = v.labels.filter((id) => stationDot(id)).length;
    if (v.data && named >= 3 && Math.abs(v.shot.half[0] - whole[0]) < 1e-9 && Math.abs(v.shot.half[1] - whole[1]) < 1e-9) bad.push(`${v.at} names ${named} stations`);
  }
  assert.deepEqual(bad, []);
});

const isWholeFigure = (shot: Shot): boolean => { const w = (camPlan('fit') as { shot: Shot }).shot.half; return Math.abs(shot.half[0] - w[0]) < 1e-9 && Math.abs(shot.half[1] - w[1]) < 1e-9; };
// ---- F3 again, in each slide's own card room (roomOfSlide, above) ----
test('F3 in each slide\'s own card room: every labelled station stands 40 px or more inside the room the cards leave on a phone, an iPad and a Mac, upright and sideways, card up and tucked', () => {
  let checked = 0, noRoom = 0, smallest = 1e9;
  const minVein = { px: 1e9, at: '' };
  const thin = new Set<string>();
  const bad: string[] = [];
  for (const [, deck] of decks) {
    const stops = stopsOf(deck);
    stops.forEach((st, i) => {
      if (st.kind !== 'slide') return;
      for (let b = 0; b <= (st.slide.beats?.length ?? 0) + 1; b++) {
        const v = viewAt(stops, { stop: i, beat: b });
        if (v.words !== 'teach' || !v.slide || (v.scene && v.scene.view !== 'body') || !v.scene?.labels.length) continue;
        const shot = typeof v.shot === 'string' ? SHOTS[v.shot as keyof typeof SHOTS] : v.shot;
        for (const vp of ROOM_SCREENS) for (const dock of [false, true]) {
          if (dock && !v.data) continue;
          const room = roomOfSlide(v.slide as unknown as Teach, !!v.data, vp, dock, shot);
          if (!room) { noRoom++; continue; }
          smallest = Math.min(smallest, room.w, room.h);
          { const vein = VEIN_UNITS * scaleOn(shot, { w: vp.w, h: vp.h, room }).pxu; if (vein < minVein.px && !isWholeFigure(shot)) { minVein.px = vein; minVein.at = `${deck.id}/${v.slide.id} ${vp.name}`; } if (vein < 8 && vp.name.startsWith('iPhone') && !isWholeFigure(shot)) thin.add(`${deck.id}/${v.slide.id}${b ? '#' + b : ''}`); }
          for (const id of v.scene.labels) {
            const p = stationDot(id); if (!p) continue;
            checked++;
            const m = marginPx(shot, p, { w: vp.w, h: vp.h, room });
            if (m < MIN_STATION_PX - 0.5) bad.push(`${deck.id}/${v.slide.id}${b ? '#' + b : ''} ${id} ${vp.name}${dock ? ' tucked' : ''} ${m.toFixed(0)} px in a ${room.w.toFixed(0)} x ${room.h.toFixed(0)} room`);
          }
        }
      }
    });
  }
  console.log(`# slide rooms: ${checked} station checks, ${noRoom} slide/screen pairs with no estimate, smallest room side ${smallest.toFixed(0)} px, thinnest vein off the overview ${minVein.px.toFixed(1)} px (${minVein.at})`);
  for (const w of WIDE_ROUTES) assert.ok([...thin].some((t) => t === w), `${w} is declared wide and still is (a vein under 8 px)`);
  assert.deepEqual([...thin].filter((t) => !WIDE_ROUTES.includes(t) && !WIDE_ROUTES.includes(t.replace(/#1$/, ''))), [], 'F6 in the slide\'s own card room: a vein 8 px or more on an iPhone, but for the declared wide routes');
  assert.ok(checked > 1000, `the sweep covered the labels (${checked})`);
  assert.deepEqual(bad, []);
});

// ---- S4: a lesion is framed with room round it (rule 4, Mohammad, 25 Nov: "do it") ----
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
test('S4: a clot on the portal trunk is framed with at least 1.5 trunk lengths of vessel each side even when it fills the whole trunk (and at least 2.5 for a clot half its length), and the frame never goes past 6 trunk lengths', () => {
  const pts = NETWORK_BY_ID.get('PV_TRUNK')!.pts as readonly (readonly number[])[];
  let trunk = 0; for (let i = 1; i < pts.length; i++) trunk += Math.hypot(pts[i]![0]! - pts[i - 1]![0]!, pts[i]![1]! - pts[i - 1]![1]!, pts[i]![2]! - pts[i - 1]![2]!);
  const slides = ['prehepatic/clot', 'prehepatic/anticoag', 'two-inflows/clot', 'two-lesions/clot', 'two-lesions/unclot', 'sites/pvt'];
  const seen = new Set<string>();
  for (const [, deck] of decks) for (const v of bodyViews(deck)) {
    const at = v.at.replace(/#\d+$/, '');
    if (!slides.includes(at)) continue;
    seen.add(at);
    const longHalf = Math.max(v.shot.half[0], v.shot.half[1]);
    assert.ok(longHalf * 2 >= trunk * 4, `${v.at}: frame ${(longHalf * 2).toFixed(2)} units holds ${(longHalf * 2 / trunk).toFixed(1)} trunks (trunk ${trunk.toFixed(2)})`);
    assert.ok(longHalf * 2 <= trunk * 6, `${v.at}: frame too wide, ${(longHalf * 2 / trunk).toFixed(1)} trunks`);
  }
  assert.deepEqual([...seen].sort(), [...slides].sort());
});

// ---- F3 at full tilt (docs/approved/tilt-parallax.md, 28 Nov): the gentle tilt turns the camera 3.5 degrees side to side and 2.5 up and down about the slide's aim, on slides too ----
import { FRAMING_TILT_RAD } from '../src/scene/camera/tilt.ts';
/** How far inside the room's edge a station stands (px) with the camera turned by (dyaw, dpitch) about the shot's aim: the exact pinhole projection, the station at its own depth. */
export function tiltedMarginPx(shot: Shot, p: KeepPoint, dv: { w: number; h: number; room: { w: number; h: number } }, dyaw: number, dpitch: number): number {
  const d = effectiveDistance(shot, dv.room, dv.h, dv.w), f = dv.h / (2 * TAN);
  const yaw = shot.yaw + dyaw, pitch = shot.pitch + dpitch, cp = Math.cos(pitch);
  const eye = [shot.target[0] + Math.sin(yaw) * cp * d, shot.target[1] + Math.sin(pitch) * d, shot.target[2] + Math.cos(yaw) * cp * d];
  const fw = [shot.target[0] - eye[0], shot.target[1] - eye[1], shot.target[2] - eye[2]].map((v) => v / d) as [number, number, number];
  const rl = Math.hypot(fw[2], fw[0]), right = [-fw[2] / rl, 0, fw[0] / rl] as const;
  const up = [right[1] * fw[2] - right[2] * fw[1], right[2] * fw[0] - right[0] * fw[2], right[0] * fw[1] - right[1] * fw[0]] as const;
  const rel = [p[0] - eye[0], p[1] - eye[1], (p[2] ?? KEEP_DEPTH) - eye[2]] as const;
  const X = rel[0] * right[0] + rel[1] * right[1] + rel[2] * right[2], Y = rel[0] * up[0] + rel[1] * up[1] + rel[2] * up[2], Z = rel[0] * fw[0] + rel[1] * fw[1] + rel[2] * fw[2];
  return Math.min(dv.room.w / 2 - Math.abs((f * X) / Z), dv.room.h / 2 - Math.abs((f * Y) / Z));
}
const TILT_CORNERS: readonly (readonly [number, number])[] = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
const worstTilted = (shot: Shot, p: KeepPoint, dv: Parameters<typeof tiltedMarginPx>[2]) => Math.min(...TILT_CORNERS.map(([x, y]) => tiltedMarginPx(shot, p, dv, x * FRAMING_TILT_RAD, y * FRAMING_TILT_RAD)));

test('F3 at full tilt: every labelled station stays 40 px or more inside the room at the corners of the tilt (7.5 degrees both ways) on a Mac, an iPad and an iPhone', () => {
  let checked = 0;
  const bad: string[] = [];
  for (const [, deck] of decks) for (const v of bodyViews(deck)) for (const id of v.labels) {
    const p = stationDot(id);
    if (!p) continue;
    for (const dv of DEVICES) { checked++; const m = worstTilted(v.shot, p, dv); if (m < MIN_STATION_PX - 0.5) bad.push(`${v.at} ${id} ${dv.name} ${m.toFixed(1)} px`); }
  }
  assert.ok(checked > 300, `the sweep covered the labels (${checked})`);
  assert.deepEqual(bad, []);
});

test('F3 at full tilt in each slide\'s own card room: the same, upright and sideways, card up and tucked', () => {
  let checked = 0;
  const bad: string[] = [];
  for (const [, deck] of decks) {
    const stops = stopsOf(deck);
    stops.forEach((st, i) => {
      if (st.kind !== 'slide') return;
      for (let b = 0; b <= (st.slide.beats?.length ?? 0) + 1; b++) {
        const v = viewAt(stops, { stop: i, beat: b });
        if (v.words !== 'teach' || !v.slide || (v.scene && v.scene.view !== 'body') || !v.scene?.labels.length) continue;
        const shot = typeof v.shot === 'string' ? SHOTS[v.shot as keyof typeof SHOTS] : v.shot;
        for (const vp of ROOM_SCREENS) for (const dock of [false, true]) {
          if (dock && !v.data) continue;
          const room = roomOfSlide(v.slide as unknown as Teach, !!v.data, vp, dock, shot);
          if (!room) continue;
          for (const id of v.scene.labels) {
            const p = stationDot(id); if (!p) continue;
            checked++;
            const m = worstTilted(shot, p, { w: vp.w, h: vp.h, room });
            if (m < MIN_STATION_PX - 0.5) bad.push(`${deck.id}/${v.slide.id}${b ? '#' + b : ''} ${id} ${vp.name}${dock ? ' tucked' : ''} ${m.toFixed(1)} px`);
          }
        }
      }
    });
  }
  assert.ok(checked > 1000, `the sweep covered the labels (${checked})`);
  assert.deepEqual(bad, []);
});

// ---- F3 on a time-lapse's push end (C-05): the days end the camera on a frame built by the slide's own pipeline, so it keeps the stations the slide labels ----
import { pushShotOf } from '../src/decks/hp/lapse-cam.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';
import { STATIONS } from '../src/scene/labels/stations.ts';
test('F3 on a time-lapse push end: every station the slide labels stands 40 px or more inside the room on every screen', async () => {
  const pushes: [string, CopiedSlide][] = [];
  for (const [id] of decks) {
    const hp = HP_DECKS.some((d) => d.id === id), ag = (AG_IDS as readonly string[]).includes(id), rw = (RW_IDS as readonly string[]).includes(id);
    const c = hp ? await loadHpDeck(id) : ag ? await loadAgDeck(id as never) : rw ? await loadSource(id as never) : null;
    for (const s of ((c as unknown as { slides: CopiedSlide[] } | null)?.slides ?? [])) if (pushShotOf(s)) pushes.push([`${id}/${s.id}`, s]);
  }
  assert.ok(pushes.length > 0, 'the talks have time-lapse pushes');
  // (no push slide names a station today, so checking only the authored labels checks nothing: each real push slide is also given every station in turn, and its push end has to take it in)
  const bad: string[] = [];
  let checked = 0, grew = 0;
  for (const [at, slide] of pushes) {
    const bare = pushShotOf(slide)!;
    for (const labels of [slide.labels ?? [], ...STATIONS.map((st) => [st.id])]) {
      const shot = pushShotOf({ ...slide, labels });
      if (!shot) continue;
      if (JSON.stringify(shot) !== JSON.stringify(bare)) grew++;
      for (const l of labels) {
        const p = stationDot(l); if (!p) continue;
        for (const dv of DEVICES) { checked++; const m = marginPx(shot, p, dv); if (m < MIN_STATION_PX - 0.5) bad.push(`${at} push ${l} ${dv.name} ${m.toFixed(0)} px`); }
      }
    }
  }
  console.log(`# lapse pushes: ${pushes.length}, ${checked} station checks, ${grew} frames grown`);
  assert.ok(checked > 0 && grew > 0, `the sweep reached stations (${checked}) and some stood outside the bare frame (${grew})`);
  assert.deepEqual(bad, []);
});
