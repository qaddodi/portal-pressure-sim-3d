// The chevrons are spaced the same on the SCREEN at every zoom (Mohammad, 20 Nov: "too many chevrons when I zoom in and not many when zoomed out, spaced equally no matter what zoom"): the lattice is chosen by octaves of the
// pitch in screen px (CHEV.PITCH_PX), a coarser octave's heads are every other head of the finer one (a head never moves when the octave changes), and the in-between heads leave across a narrow band of the octave (chevKeep).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shaderText } from './shader-text.ts';
import { CHEV, CHEVRON_GLSL, CHEV_LEAVE_FROM, CHEV_LEAVE_TO, CHEV_LEVEL_MIN, chevAlphaJs, chevKeepJs, chevLevel, chevSizeJs } from '../src/scene/blood/chevron-glsl.ts';
import { CHEV_UNIFORMS } from '../src/scene/blood/chevron-uniforms.ts';
import { VESSEL_FS } from '../src/scene/vessels/shaders.ts';
import { MICRO_FS } from '../src/scene/micro3d/cel3d.ts';

const BASE = 28;   // the Anatomy's base pitch, figure units
const FITS = [['iPhone', 390, 844], ['Mac pane', 800, 600], ['Mac', 1440, 900]] as const;
const ZOOMS = [0.25, 0.35, 0.5, 0.71, 1, 1.41, 2, 2.83, 4, 5.66, 8];
/** CSS px to a figure unit at the default fit (1 scene unit = 300 figure units; the fit is min(w / 2.64, h / 3.88) px to a scene unit) times the zoom. */
const pxPerUnit = (w: number, h: number, z: number): number => Math.min(w / (2 * 1.32), h / (2 * 1.94)) / 300 * z;

test('at 0.25x to 8x of the default fit the lattice is 0.5 to 1 pitch and the heads on show stand 0.7 to 1.4 pitches apart (92 to 184 px), the pitch the geometric middle', () => {
  const lo = CHEV.PITCH_PX * Math.pow(2, -CHEV.LEAVE_AT), hi = CHEV.PITCH_PX * Math.pow(2, CHEV.LEAVE_AT);
  for (const [name, w, h] of FITS) for (const z of ZOOMS) {
    const ppu = pxPerUnit(w, h, z), lvl = chevLevel(CHEV.PITCH_PX / ppu, BASE);
    const fine = lvl.P * ppu;
    assert.ok(fine >= CHEV.PITCH_PX / 2 - 1e-6 && fine <= CHEV.PITCH_PX + 1e-6, `${name} ${z}x: the lattice ${fine.toFixed(1)} px`);
    // the heads on show (keep over a half): every head of the lattice until the odd ones have left, every other head after
    const shown: number[] = [];
    for (let j = -64; j <= 64; j++) if (chevKeepJs(j, lvl.n0, lvl.lv) >= 0.5) shown.push(j);
    const gap = shown.length > 1 ? (shown[1]! - shown[0]!) * fine : Infinity;
    assert.ok(gap >= lo - 1e-6 && gap <= hi + 1e-6, `${name} ${z}x: heads ${gap.toFixed(1)} px apart (${lo.toFixed(0)} to ${hi.toFixed(0)})`);
  }
});

// Mohammad's 2 Dec capture (4 Dec review): the heads of ONE vessel came in two sizes, big and small in turn, at most zooms. Root cause: the in-between heads of the finer octave shrank across the WHOLE octave (keep exp2(1 - f) - 1), so a head was
// not whole for most of the zoom range and every vessel read big, small, big, small. They now leave across a narrow band (CHEV.LEAVE_BAND of the octave) and are whole outside it. This is the general rule, over every head and every phase of the octave.
test('every head is whole (one size, fully inked) at every zoom except inside the narrow band where the in-between heads leave', () => {
  const STEP = 0.001;
  let notWhole = 0, phases = 0;
  for (let f = 0; f < 1 - 1e-9; f += STEP) {
    phases++;
    const sizes = new Set<string>();
    for (let j = -32; j <= 32; j++) {
      const keep = chevKeepJs(j, 0, f);
      if (keep > 0) sizes.add(`${chevSizeJs(keep).toFixed(4)}:${chevAlphaJs(keep).toFixed(4)}`);
    }
    const inBand = f > CHEV_LEAVE_FROM - 1e-9 && f < CHEV_LEAVE_TO + 1e-9;
    if (sizes.size > 1) notWhole++;
    if (!inBand) assert.equal(sizes.size, 1, `phase ${f.toFixed(3)} of the octave: the heads on show are not all one size (${[...sizes].join(' ')})`);
  }
  assert.ok(notWhole / phases <= CHEV.LEAVE_BAND + 2 * STEP, `${(100 * notWhole / phases).toFixed(1)}% of the octave has two sizes`);
  assert.ok(CHEV.LEAVE_BAND <= 0.2 && CHEV.LEAVE_BAND >= 0.1, 'narrow, yet wide enough that a head shrinks over a few px of zoom and never pops');
  assert.ok(Math.abs(CHEV.LEAVE_AT - 0.5) < 1e-9, 'centred, so the spacing swings the same either side of the pitch');
});

test('a head that leaves does so smoothly, and each head stands still when the octave changes', () => {
  for (let n = -4; n <= 4; n++) {
    const eps = 1e-7, below = chevLevel(BASE * Math.pow(2, n + 1) * (1 - eps), BASE), above = chevLevel(BASE * Math.pow(2, n + 1) * (1 + eps), BASE);
    assert.equal(below.n0, n); assert.equal(above.n0, n + 1);
    // head positions in figure units (j P) and their weights, over a window: the same heads at the same weights before and after the switch
    const at = (l: ReturnType<typeof chevLevel>) => { const m = new Map<number, number>(); for (let j = -64; j <= 64; j++) { const wgt = chevKeepJs(j, l.n0, l.lv); if (wgt > 1e-3) m.set(Math.round(j * l.P * 1e6) / 1e6, wgt); } return m; };
    const a = at(below), b = at(above);
    for (const [pos, wgt] of b) { if (Math.abs(pos) > 60 * BASE * Math.pow(2, n)) continue; assert.ok(a.has(pos), `octave ${n}: a head at ${pos} appears from nowhere`); assert.ok(Math.abs(a.get(pos)! - wgt) < 1e-3, `octave ${n}: head ${pos} weight ${a.get(pos)} to ${wgt}`); }
    for (const [pos, wgt] of a) { if (Math.abs(pos) > 60 * BASE * Math.pow(2, n)) continue; assert.ok(b.has(pos) || wgt < 1e-3, `octave ${n}: a head at ${pos} vanishes`); }
  }
  let prev = chevKeepJs(1, 0, 0), jump = 0;
  for (let f = 0.001; f <= 1; f += 0.001) { const k = chevKeepJs(1, 0, f); jump = Math.max(jump, Math.abs(k - prev)); prev = k; assert.ok(k >= 0 && k <= 1); }
  assert.ok(jump < 0.06, `no jump per 0.001 of an octave: ${jump.toFixed(3)}`);
  for (let f = 0; f <= 1; f += 0.05) assert.equal(chevKeepJs(2, 0, f), 1, 'the heads of the next octave are whole');
  assert.equal(chevKeepJs(1, 0, 0), 1); assert.equal(chevKeepJs(1, 0, CHEV_LEAVE_FROM), 1); assert.equal(chevKeepJs(1, 0, CHEV_LEAVE_TO), 0); assert.equal(chevKeepJs(1, 0, 1), 0);
});

test('the shader\'s keep is the twin\'s: the same band, from the same two numbers', () => {
  assert.match(CHEVRON_GLSL, new RegExp(`return 1\\.0 - smoothstep\\(${CHEV_LEAVE_FROM}, ${CHEV_LEAVE_TO}, lv - n0 - m\\);`));
});

test('the shaders choose the octave from the screen px with no floor short of CHEV_LEVEL_MIN, and the lattice stands on the stream\'s distance (the flow phase carries over)', () => {
  assert.ok(CHEV_LEVEL_MIN <= -8);
  assert.match(VESSEL_FS, /float lv = max\(-10\.0, log2\(Pt \* max\(abs\(Bm\), 0\.05\) \/ 28\.0\)\);/);
  assert.match(VESSEL_FS, new RegExp(`float Pt = ${CHEV.PITCH_PX}\\.0 \\* wpc;`));
  assert.match(VESSEL_FS, /float n0 = floor\(lv\), P = 28\.0 \* exp2\(n0\);/);
  assert.match(VESSEL_FS, /float j = floor\(\(se - Dm\) \/ P \+ 0\.5\);/);
  assert.match(VESSEL_FS, /chevKeep\(j, n0, lv\)/);
  assert.match(MICRO_FS, new RegExp(`float lv = max\\(-10\\.0, log2\\(${CHEV.PITCH_PX}\\.0 \\* wpc / max\\(uFlowPitch, 1e-5\\)\\)\\);`));
  assert.match(MICRO_FS, /float j = floor\(\(vArc - uFlowT\) \/ P \+ 0\.5\), x = vArc - uFlowT - j \* P;/);
  assert.match(MICRO_FS, /chevKeep\(j, n0, lv\)/);
});

// Mohammad, 20 Nov: "WAY TOO MANY chevrons". The spacing is one table: CHEV.PITCH_PX, 130 CSS px (b3058ef3 CHEV_PITCH). It had been 60 since the Mac fit was judged "no chevrons":
// at 60 the lattice (0.5 to 1 pitch) was 30 to 60 px and the density 2.2x. The pitch is a CSS-px length at every device pixel ratio and every zoom, never a device-px or a per-zoom number.
test('the spacing is 130 CSS px at every device pixel ratio and zoom: the shader\'s pitch comes from CSS px (wpc), never from dpr', () => {
  assert.equal(CHEV.PITCH_PX, 130, 'the pitch');
  for (const dpr of [1, 2, 3]) for (const [name, w, h] of FITS) for (const z of ZOOMS) {
    const ppuCss = pxPerUnit(w, h, z), wpc = 1 / ppuCss * 300 / 300;   // figure units under one CSS px (the canvas is w x h CSS px at every ratio: only the drawing buffer is x dpr)
    const lvl = chevLevel(CHEV.PITCH_PX * (1 / ppuCss), BASE);
    const fineCss = lvl.P * ppuCss, fineDev = fineCss * dpr;
    assert.ok(fineCss >= CHEV.PITCH_PX / 2 - 1e-6 && fineCss <= CHEV.PITCH_PX + 1e-6, `${name} ${z}x @${dpr}x: lattice ${fineCss.toFixed(1)} CSS px`);
    assert.ok(Math.abs(fineDev / dpr - fineCss) < 1e-9, 'the same CSS spacing on every screen');
    void wpc;
  }
  // no per-device term in the head lattice: the pitch line, the octave and the head's size read wpc (CSS px) and nothing of dpr
  const chev = VESSEL_FS.slice(VESSEL_FS.indexOf('vec2 chevOne('), VESSEL_FS.indexOf('float chevOrange('));
  assert.doesNotMatch(chev, /dpr/);
  const pitchLine = VESSEL_FS.split('\n').find((l) => l.includes('float Pt ='))!;
  assert.doesNotMatch(pitchLine, /dpr/); assert.match(pitchLine, /\* wpc;/);
  assert.ok(VESSEL_FS.includes('vW * 2.0 / (res.y * projY) * vU'), 'wpc: scene units under one CSS px (res is the canvas in CSS px), handed to flowHeads');
});

// (25 Dec review F1: a shader's program is its source text, so a number written into it throws away the phone's compiled programs when it is retuned)
test('retuning the head\'s size changes no shader text: it reaches every program as one uniform', () => {
  assert.match(shaderText(CHEVRON_GLSL), /min\(uChevHead\.x \* R, max\(uChevHead\.y \* R, uChevHead\.z \* wpc\)\)/);
  assert.match(shaderText(CHEVRON_GLSL), /float L = uChevHead\.w \* hw/);
  assert.doesNotMatch(shaderText(VESSEL_FS), /0\.85 \* R|0\.92 \* R|4\.2 \* wpc|2\.8 \* hw/);
  assert.doesNotMatch(shaderText(MICRO_FS), /0\.85 \* R|0\.92 \* R|4\.2 \* wpc|2\.8 \* hw/);
  const u = CHEV_UNIFORMS.uChevHead.value;
  assert.deepEqual([u.x, u.y, u.z, u.w], [CHEV.SHARE_MAX, CHEV.SHARE, 0.5 * CHEV.MIN_W_PX, 2 * CHEV.LEN_OF_W]);
});
