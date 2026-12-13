import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UI } from '../src/ui/strings.generated.ts';
import { VIEWS } from '../src/ui/shell/views.ts';
import { STAIN_ID, stainOfFigure, TILE_HEX, DROPS, DROP_PATH } from '../src/ui/shell/figure-switch.ts';
import { stainPillOn, stainSlot, pillSpace, viewRoom, freeRoom, layoutClass, figureRoomInputs, lobuleRoom, sinusoidRoom, STAIN_PILL_MIN_H } from '../src/ui/shell/room.ts';
import { TRI_HEX, HNE_HEX, RET_HEX } from '../src/scene/lobule/trichrome.ts';

// The stain pill (owner, 2 Dec 2026, mock A; docs/approved/stain-pill.md): four choices over the view pill, once the camera has arrived at the Lobule, never clipped, the same pick as Show > Stain,
// and built as a second view pill (its glass, its sliding choice and its rules are the view pill's own).

const src = (f: string) => readFileSync(f, 'utf8');
const css = src('src/ui/shell/shell.css'), pill = src('src/ui/shell/TopBar.tsx'), menu = src('src/ui/shell/ShowMenu.tsx'), dock = src('src/ui/shell/Dock.tsx');
const app10 = src('src/ui/styles/app-10-thumb-dock.css'), cells = src('src/ui/shell/tap-cells.css'), glass = src('src/ui/glass.css'), glide = src('src/ui/treat/seg-glide.copied.ts');

// Wiring checks over source text, by exact substring (the repo's ratchet keeps regexes over source out of new tests, tests/source-grep-allow.json).
const has = (text: string, part: string, msg?: string): void => assert.ok(text.includes(part), msg ?? `missing: ${part}`);
const lacks = (text: string, part: string, msg?: string): void => assert.ok(!text.includes(part), msg ?? `should not hold: ${part}`);
/** The body of the first rule that starts with `head` (up to its closing brace). */
const rule = (text: string, head: string): string => { const i = text.indexOf(head); assert.ok(i >= 0, `no rule: ${head}`); return text.slice(i, text.indexOf('}', i)); };

test('the pill is for the Lobule only (not the Sinusoid, the Anatomy or the Circuit), and takes the view pill\'s slot there', () => {
  for (const v of VIEWS) assert.equal(stainPillOn(v.id, 844), v.id === 'lobule', `${v.id}`);
  assert.equal(stainPillOn(undefined, 844), false); assert.equal(stainPillOn(null, 844), false);
  for (const v of VIEWS) assert.equal(stainSlot(v.id, 844), v.id === 'lobule' ? pillSpace() : 0, `${v.id}`);
  assert.equal(pillSpace(), 50, '8 px gap and the 42 px pill');
});

test('it comes once the camera has ARRIVED, not during the flight: it reads the view the camera landed at, which is cleared the moment another view is asked for', () => {
  has(pill, 'useShell((s) => s.landed)'); has(pill, 'const fade = fadeAttrs(stainPillOn(landed, h))');
  lacks(pill, 'stainPillOn(view', 'never the view asked for: that is the start of the flight');
  const va = src('src/ui/shell/view-actions.ts');
  const same = va.indexOf('if (s.view === p.view) return;'), clear = va.indexOf('if (s.landed != null) useShell.setState({ landed: null })');
  assert.ok(same >= 0 && clear > same && clear - same < 120, 'cleared as soon as the view changes');
  has(va, 'sceneApi.onCameraMoving(', 'the camera\'s own start and end, not a poll'); lacks(va, 'clock.every('); has(va, 'useShell.getState().view === v) useShell.setState({ landed: v })');
  has(src('src/ui/shell/Shell.tsx'), 'watchLanding()');
  has(src('src/ui/shell/store.ts'), 'landed: \'anatomic\'');
});
test('arrived means the camera\'s flight, begun after the ask, has landed (events, not a delay)', async () => {
  const { landingStep } = await import('../src/ui/shell/view-actions.ts');
  // asked, the flight starts, the flight lands: arrived only at the landing
  let r = landingStep(false, 'start'); assert.deepEqual(r, { armed: true, arrived: false });
  assert.equal(landingStep(r.armed, 'end').arrived, true);
  // a landing nobody began after the ask (an old flight's end) is not an arrival
  assert.equal(landingStep(false, 'end').arrived, false);
  // a flight that starts late still lands before the pill: nothing is decided by a clock until the grace is over
  assert.equal(landingStep(false, 'grace', true).arrived, false); assert.equal(landingStep(true, 'end').arrived, true);
  // no flight at all (already framed): the grace says so
  assert.equal(landingStep(false, 'grace', false).arrived, true);
});
test('the camera tells its start and end: rig.update fires onMoving on each change of isMoving', () => {
  const rig = src('src/scene/camera/rig.ts');
  has(rig, 'onMoving(fn: (on: boolean) => void)'); has(rig, 'if (on !== this.wasMoving)');
  has(src('src/scene/api.ts'), 'onCameraMoving:'); has(src('src/scene/api.ts'), '=> cel.rig.onMoving(fn)');
});

test('it eases in and out (its face and choices fade and rise on the surface\'s own time, never the box: a faded whole loses its blur), never pops', () => {
  has(pill, '<span className="vp-face" data-glass aria-hidden="true" {...fade} />'); has(pill, 'data-stain-pills {...fade}');
  const on = rule(css, '> .nb-views.nb-stain > [data-fade] {'); has(on, 'transition: opacity var(--d-surface)'); has(on, 'transform var(--d-surface)');
  const off = rule(css, '> .nb-views.nb-stain > [data-fade="off"] {');
  assert.ok(off.includes('transform: translateY(8px)') && off.includes('transition: opacity var(--d-surface)') && off.includes('transform var(--d-surface)') && off.includes('!important'), 'leaving takes the arrival\'s time and carries its drop (fade.css\'s short opacity-only leave is !important, so this is too)');
  has(css, '@starting-style { .app .vdock:not(.mini) > .nb-views.nb-stain > [data-fade="on"]');
  has(css, 'prefers-reduced-motion: reduce) { .app .vdock:not(.mini) > .nb-views.nb-stain > [data-fade] { transform: none', 'Reduce Motion fades only');
  lacks(css, '.nb-views.nb-stain[data-fade', 'nothing fades the box');
});

test('the room: the Lobule\'s leaves the slot clear, every other view\'s is as it was (the Sinusoid, Anatomy and Circuit have no pill)', () => {
  for (const [w, h, b] of [[1440, 900, 0], [820, 1180, 20], [375, 812, 34]] as const) {
    const vp = { w, h, safe: { top: 0, right: 0, bottom: b, left: 0 } }, d = layoutClass(w < 1000);
    const a = figureRoomInputs(vp, d), z = figureRoomInputs(vp, d, 'lobule');
    assert.equal(z.botOcc - a.botOcc, 50);
    assert.equal(lobuleRoom(vp, a).h - lobuleRoom(vp, z).h, 50, `${w}: lobule`);
    for (const v of ['anatomic', 'circuit', 'sinusoid']) assert.equal(figureRoomInputs(vp, d, v).botOcc, a.botOcc, `${w}: ${v} unchanged`);
    assert.deepEqual(sinusoidRoom(vp, figureRoomInputs(vp, d, 'sinusoid')), sinusoidRoom(vp, a));
    assert.deepEqual(viewRoom('circuit', vp, d), freeRoom(vp, d)); assert.deepEqual(viewRoom('anatomic', vp, d), freeRoom(vp, d));
  }
});

test('a phone held sideways keeps its room: under 500 px high there is no pill and no slot', () => {
  assert.equal(stainPillOn('lobule', 390), false); assert.equal(stainSlot('lobule', 390), 0); assert.equal(stainPillOn('lobule', 500), true);
  const vp = { w: 844, h: 390, safe: { top: 0, right: 0, bottom: 21, left: 0 } };
  assert.equal(figureRoomInputs(vp, 'phone-landscape', 'lobule').botOcc, figureRoomInputs(vp, 'phone-landscape').botOcc);
  assert.equal(STAIN_PILL_MIN_H, 500);
});

test('the four choices are Show > Stain\'s own words and picks, and the menu and the pill read one table', () => {
  assert.deepEqual(UI.menus.stain.map((r) => r.label), ['Gross', 'H&E', 'Trichrome', 'Reticulin']);
  assert.deepEqual(UI.menus.stain.map((r) => STAIN_ID[r.label]), ['gross', 'hne', 'trichrome', 'reticulin']);
  has(pill, 'UI.menus.stain.map'); has(pill, 'setStainPick(id)'); has(pill, 'stainOfFigure(s.figure)');
  has(menu, 'STAIN_ID[r.label]'); lacks(menu, 'const STAIN_ID');
  assert.equal(stainOfFigure({ trichrome: false }), 'gross');
});

test('the drops wear the figure\'s own stain hexes (one source) and each stain has its own drop', () => {
  assert.equal(TILE_HEX.hneCyto, HNE_HEX.cyto1); assert.equal(TILE_HEX.hneNucleus, HNE_HEX.nucleus);
  assert.equal(TILE_HEX.triCyto, TRI_HEX.cyto1); assert.equal(TILE_HEX.triCollagen, TRI_HEX.collagen); assert.equal(TILE_HEX.triDense, TRI_HEX.dense);
  assert.equal(TILE_HEX.retCyto, RET_HEX.cyto1); assert.equal(TILE_HEX.retFibre, RET_HEX.fibre);
  for (const k of ['gross', 'hne', 'trichrome', 'reticulin'] as const) assert.ok(DROPS[k].from && DROPS[k].to && DROPS[k].edge, `${k} has a drop`);
  assert.equal(DROPS.gross.empty, true, 'Gross, with no stain, is the empty drop'); assert.equal(DROPS.hne.empty, undefined);
  assert.equal(DROPS.reticulin.fibres!.length, 4, 'reticulin carries its net of four fibres'); assert.equal(DROPS.hne.fibres, undefined);
  assert.equal(new Set(['gross', 'hne', 'trichrome', 'reticulin'].map((k) => DROPS[k as 'hne'].from + DROPS[k as 'hne'].to)).size, 4, 'no two drops share a colour pair');
});
test('the drop is one svg outline (a tip over a circle), drawn by the pill and clipped for the net', () => {
  assert.ok(DROP_PATH.startsWith('M50 5 L') && DROP_PATH.includes(' A31 31 0 1 1 ') && DROP_PATH.endsWith(' Z'), 'a tip over a circle, drawn as one outline');
  has(pill, 'clipPath'); has(pill, 'd.fibres &&'); has(pill, 'className="ns-drop"');
});

// ---- built as a second view pill: shared code, not copied styles (owner, 2 Dec 2026: the glass, the sliding choice) ----
test('it is a second .nb-views with its own face and a .seg: so it gets the view pill\'s glass blur, its gliding choice and its rules', () => {
  has(pill, 'className="nb-views nb-stain" id="nbStain"'); has(pill, '<span className="vp-face" data-glass aria-hidden="true"'); has(pill, 'className="seg" id="stainSeg"');
  has(dock, '<StainPill />');
  has(pill, 'data-glass', 'the stain pill\'s face says data-glass, like the view pill\'s, so the one glass blurs it with it');
  has(glide, 'const SEL = \'.seg,', 'the sliding choice finds every .seg');
});
test('every dock-pill rule that names #viewSeg names #stainSeg beside it, so the one look is the one rule', () => {
  for (const [name, text] of [['app-10-thumb-dock.css', app10], ['tap-cells.css', cells]] as const)
    for (const line of text.split('\n')) if (/\.nb-views[^{]*#viewSeg/.test(line.split('{')[0]!)) has(line.split('{')[0]!, ':is(#viewSeg, #stainSeg)', `${name}: ${line.slice(0, 80)}`);
});
test('the stain\'s own css states no glass, fill or choice look of its own: where it stands, the drop, the paddings and the arrival', () => {
  const block = css.slice(css.indexOf('/* The stain pill (docs/approved/stain-pill.md'));
  for (const prop of ['backdrop-filter', 'background:', 'box-shadow: 0 0 1px', 'color-mix(in srgb, var(--text) 9%']) assert.ok(!block.includes(prop), `no ${prop} here`);
  has(block, '> .nb-views.nb-stain { --nb-gap: 8px; --nb-h: 42px; bottom: calc(100% + var(--nb-gap) + var(--nb-h) + var(--nb-gap))');
});

// ---- never clipped: the pill's width from its own stylesheet, at each screen width ----
// Text widths of Inter 600 at 14 px (Inter-SemiBold, measured with Pillow, 1 Dec 2026), plus 4%: the width is read from the stylesheet's own numbers, so a padding added there is judged here.
const TEXT14: Record<string, number> = { Gross: 39.64, 'H&E': 28.19, Trichrome: 69.19, Reticulin: 58.46 };
const BTN = '.nb-views.nb-stain #stainSeg button';
function widthAt(vw: number): number {
  let gap = 0, padL = 0, padR = 0, tile = 0, font = 14, hideTile = false;
  const apply = (body: string, sel: 'btn' | 'tile') => {
    if (sel === 'btn') {
      const m = /gap:\s*(\d+)px/.exec(body); if (m) gap = +m[1]!;
      const p = /padding:\s*0\s+(\d+)px(?:\s+0\s+(\d+)px)?/.exec(body); if (p) { padR = +p[1]!; padL = p[2] !== undefined ? +p[2] : +p[1]!; }
      if (/font-size:\s*var\(--fs-12\)/.test(body)) font = 12;
    } else {
      const t = /--tile:\s*(\d+)px/.exec(body); if (t) tile = +t[1]!;
      if (/display:\s*none/.test(body)) hideTile = true;
    }
  };
  // (the view pill's own 359 and 299 rules reach this pill too through the shared selector: the words step to 12 px, the paddings to 10 and 6; the stain's own rules, later and heavier, set theirs)
  if (vw <= 359) font = 12;
  apply(css.slice(css.indexOf(BTN + ' {') + BTN.length + 2).split('}')[0]!, 'btn');
  apply(/\.ns-drop \{([^}]*)\}/.exec(css)![1]!, 'tile');
  for (const m of css.matchAll(/@media \(max-width: (\d+)px\) \{([^@\n]*)\}\s*(?=\n|$)/g)) {
    if (vw > +m[1]!) continue;
    for (const r of m[2]!.matchAll(/(\.nb-views\.nb-stain #stainSeg button|\.ns-drop) \{([^}]*)\}/g)) apply(r[2]!, r[1] === BTN ? 'btn' : 'tile');
  }
  const t = hideTile ? 0 : tile, g2 = hideTile ? 0 : gap;
  const seg = Object.values(TEXT14).map((w) => padL + t + g2 + (w * font / 14) * 1.04 + padR);
  return 12 + seg.reduce((a, b) => a + b, 0) + 2 * 3;
}
test('the pill is never wider than the screen less 16 px, on every phone, an iPad and a page-zoomed phone', () => {
  for (const vw of [260, 280, 299, 300, 319, 320, 340, 359, 360, 375, 390, 400, 414, 419, 420, 430, 480, 820, 1440]) {
    const w = widthAt(vw);
    assert.ok(w <= vw - 16, `${vw}px screen: the stain pill is ${w.toFixed(0)} px, room is ${vw - 16}`);
  }
  assert.ok(Math.abs(widthAt(1440) - 381) < 12, `laptop width ${widthAt(1440).toFixed(0)}`);
  assert.ok(widthAt(375) <= 345, `iPhone 375 width ${widthAt(375).toFixed(0)}`);
});

test('the zoom pill and the note stand over the pill\'s slot by the one published lift', () => {
  has(src('src/ui/shell/Shell.tsx'), 'publishReaderVar(\'--stain-lift\', `${Math.round(stain)}px`)');
  for (const [f, head] of [['src/ui/css3d-over-2d.css', '.zoom-pill {'], ['src/ui/shell/shell.css', '.sh-toast {'], ['src/ui/case/guard.css', '.zoom-pill {'], ['src/ui/case/guard.css', '.sh-toast {']] as const)
    has(rule(src(f), head), '--stain-lift', f);
});

// ---- the tissue changes in step with the pill's highlight: one time, one curve (owner, 2 Dec 2026) ----
test('the stain\'s crossing and the pill\'s sliding highlight are one time and one curve, from the same two tokens', async () => {
  const { TRI_EASE_MS, triEase } = await import('../src/scene/lobule/trichrome.ts');
  const { D_SMALL, EASE_MOVE } = await import('../src/ui/motion.ts');
  const { easeMove, cubicBezierOf } = await import('../src/clock/tween.ts');
  assert.equal(TRI_EASE_MS, D_SMALL, 'the stain takes the pill highlight\'s time'); assert.equal(triEase, easeMove, 'and its curve');
  // the highlight's own stylesheet takes the same two tokens, and the tokens' TS face is the CSS value
  const glide = src('src/ui/styles/app-11-deck-visuals.css');
  has(rule(glide, '.seg-glide.glide-gpu::before {'), 'transition: translate var(--d-small) var(--ease-move), scale var(--d-small) var(--ease-move)');
  const tokens = src('src/ui/styles/tokens.css');
  assert.equal(+/--d-small:\s*(\d+)ms/.exec(tokens)![1]!, D_SMALL); assert.ok(tokens.includes(`--ease-move: ${EASE_MOVE}`));
  const probe = cubicBezierOf(EASE_MOVE); for (const x of [0, .1, .25, .5, .75, .9, 1]) assert.equal(triEase(x), probe(x));
  assert.ok(triEase(.5) > .49 && triEase(.5) < .51 && triEase(0) === 0 && triEase(1) === 1);
  // the tissue plate that only changes the stain crosses on that time and curve, not its own
  const lob = src('src/scene/micro3d/lobule3d.ts');
  has(lob, 'ms = stainOnly ? TRI_EASE_MS : PLATE_CROSS_MS'); has(lob, 'const e = stainOnly ? triEase(this.crossT)');
});

// ---- the whole picture changes together: the fine fibres leave and return on the stain's own time and curve, and not before the rest (owner, 2 Dec 2026) ----
test('the fine-fibre window fades on the stain\'s time and curve, starts only when the change does, and its replacement is painted during the crossing', async () => {
  const { DETAIL_FADE_MS } = await import('../src/scene/lobule/strand-detail.ts');
  const { TRI_EASE_MS, triEase } = await import('../src/scene/lobule/trichrome.ts');
  assert.equal(DETAIL_FADE_MS, TRI_EASE_MS, 'the window and the stain take one time');
  const { StrandDetail } = await import('../src/scene/lobule/strand-detail-layer.ts');
  const { Texture, Vector4, Object3D, PerspectiveCamera } = await import('three');
  const blank = new Texture(), u = {
    uStrD: { value: blank }, uDet: { value: new Vector4() }, uDetHalf: { value: 0 }, mapD: { value: blank }, uDetT: { value: 0 },
    uStrD0: { value: blank }, uDet0: { value: new Vector4() }, mapD0: { value: blank }, uDetT0: { value: 0 },
  };
  const d = new StrandDetail(u, blank, () => undefined) as unknown as { step(f: unknown): boolean; cur: unknown; dead: boolean };
  const key = StrandDetail.keyOf('plate', 'stain', 'hne');
  d.dead = true; d.cur = { tex: new Texture(), tissue: null, win: { u: 0, v: 0, s: 0.3 }, key };
  const cam = new PerspectiveCamera(), plate = new Object3D();
  const frame = (now: number, calm: boolean) => d.step({ camera: cam, plate, side: 1, devW: 1000, moving: false, calm, shown: true, now, look: 'dark', half: 'stain', stain: 'hne', plateKey: 'plate', tissue: null, ahead: null });
  let t = 1000; frame(t, true);
  for (let i = 0; i < 40; i++) { t += 16; frame(t, true); }
  assert.equal(u.uDet.value.w, 1, 'a settled window shows whole');
  // the click on another stain, while it is painted: nothing of the screen has changed, so the window stays
  for (let i = 0; i < 10; i++) { t += 16; frame(t, true); assert.equal(u.uDet.value.w, 1, 'it stays until the change starts'); }
  // the change starts (calm goes false): it leaves over the stain's own time, on its curve
  const t0 = t, seen: number[] = [];
  for (let i = 0; i < 40; i++) { t += 16; frame(t, false); seen.push(u.uDet.value.w); }
  const gone = seen.findIndex((v) => v === 0) + 1;
  assert.ok(gone * 16 >= TRI_EASE_MS - 16 && gone * 16 <= TRI_EASE_MS + 32, `it left in ${gone * 16} ms, the stain's is ${TRI_EASE_MS}`);
  const mid = seen[Math.floor(TRI_EASE_MS / 16 / 2) - 1]!;
  assert.ok(Math.abs(mid - triEase(1 - (Math.floor(TRI_EASE_MS / 16 / 2) * 16) / TRI_EASE_MS)) < 0.06, 'on the stain\'s curve');
  assert.ok(t - t0 > 0);
  // the scene keeps the window through the wait for the paint (no early leave at the click) and hands the layer what a plate that has come brings
  const lob = (await import('node:fs')).readFileSync('src/scene/micro3d/lobule3d.ts', 'utf8');
  assert.ok(!lob.includes('(half === \'look\' || this.stainShown === stain)'), 'the click on a stain still being painted no longer drops the window');
  assert.ok(lob.includes('const ahead = rd ?') && lob.includes('tissue: this.plateParams, ahead,'), 'a plate that has come hands its window to the layer');
});
