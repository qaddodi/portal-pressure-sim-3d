// The project's rules (scripts/lint-rules.mjs): each has one source that passes and one that fails, and the repo itself has no hit of a strict rule (the few rules in TOUCHED_RULES fail only on a line a branch changes: scripts/touched-lines.mjs).
// These replace the grep tests tests/one-clock.test.ts and the `||` check in tests/any-moving.test.ts: a syntax tree does not trip over comments or strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { storesMade, storeTableProblems, legacyFile, reducedMotionJumps, reducedMotionCounts, judgeReducedMotion, lintFiles, judge, RULES, TOUCHED_RULES, touchedHits, longLinesTouched, conflictMarkers, deadLintDirectives, typeSilencers, cssProblems, longLines, LONG_LINE, cssShape, cssShapeOf, judgeCssShape, focusRingHits, borderChevronHits, ratingWordRateHits, ratingInkHits, textCloud, rootHasHits, wideHasHits, naSpellingHits, importCycles } from '../scripts/lint-rules.mjs';
import { commentRuns, commentExcess, commentJudged } from '../scripts/comment-lines.mjs';
import { newTestFileProblems } from '../scripts/test-growth.mjs';
import { TEXT_RATCHETS, countText } from '../scripts/text-ratchets.mjs';
import { judgeRatchet } from '../scripts/css-ratchets.mjs';

type Hit = { rule: string; path: string; line: number; text: string };
const lint = (path: string, text: string): string[] => (lintFiles([{ path, text }]) as Hit[]).map((h) => h.rule);

const CASES: Array<[rule: string, path: string, bad: string, good: string]> = [
  ['unknown-flag', 'src/ui/x.ts', "const a = flagValue('nosuch'); const b = new URLSearchParams(location.search).has('mystery');", "const a = flagValue('perf'); const b = new URLSearchParams(location.search).has('take'); const m = map.get('mystery');"],
  ['unnamed-system', 'src/ui/x.ts', "clock.on('tween', step, 5);", "clock.on('tween', step, 5, { name: 'x' });"],
  ['page-ask-without-dom', 'src/ui/x/Pane.tsx', "clock.hold('scope'); clock.invalidate('scope', { steady: true }); const v = new Ease(0, 'head');",
    "clock.hold('scope', DOM); clock.invalidate('scope', { ...DOM, steady: true }); clock.frameFor('t', 90, DOM); const v = new Ease(0, 'head', undefined, clock, DOM);\n"
      + "clock.hold('ride', { draws: 'figure' });"],
  ['lower-first-letter', 'src/ui/x.tsx', 'const a = `Counted: ${t.charAt(0).toLowerCase()}${t.slice(1)}`; const b = t.slice(0, 1).toLowerCase() + t.slice(1);',
    'const a = `Counted: ${lcFirst(t)}`; const b = t.toLowerCase(); const c = t.charAt(1).toLowerCase(); const d = /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;'],
  ['escape-outside-layers', 'src/ui/x/Menu.tsx', "const key = (e) => { if (e.key === 'Escape') close(); }; function f(k) { switch (k) { case 'Escape': return 1; } }", "const off = openLayer({ id: 'menu', close }); const k = e.key === 'Enter'; const s = 'Escape';"],
  ['cached-import-no-reset', 'src/ui/x.ts', "let l; const f = () => (l ??= import('./a.ts').then((m) => m.a));", "const part = lazyPart(() => import('./a.ts').then((m) => m.a)); let m; const g = () => (m ??= build(1));"],
  ['minus-after-tofixed', 'src/ui/x.ts', "const t = v.toFixed(1).replace('-', '−');", "const t = fmt(v, 1); const u = s.replace('-', '−'); const w = v.toFixed(1).replace('.', ',');"],
  ['raf-outside-clock', 'src/scene/x.ts', 'requestAnimationFrame(tick);', '// requestAnimationFrame is the clock\'s\nconst s = "requestAnimationFrame"; frameFor("x");'],
  ['chained-step', 'src/scene/x.ts', 'const m = a.moving() || this.stepCava(dt);', 'const m = anyMoving(a.moving(), this.stepCava(dt)); const g = ready && this.update(dt);'],
  ['fixed-stall-cap', 'src/scene/x.ts', 'const dt = Math.min(100, now - this.last); const s = Math.min(0.1, Math.max(0, (nowMs - this.at) / 1000)); let left = Math.min(0.1, Math.max(0, dt));',
    'const dt = Math.min(clock.hitchCap(100), now - this.last); const w = Math.min(120, width - pad); const k = Math.min(f.motionDt, 50);'],
  ['raw-glide-time', 'src/scene/x.ts', 'const k = Math.min(1, (clock.now() - t0) / GLIDE_MS);', 'const k = Math.min(1, (clock.motionAt() - t0) / GLIDE_MS); const waited = clock.now() - t0;'],
  ['motion-literal', 'src/ui/x.ts', "const e = 'cubic-bezier(.3, 0, .2, 1)'; const FADE_MS = 300; v.to(1, { ms: 240 }); el.animate(k, { duration: 380 }); fadeRate(180); const c = clock.hitchCap(100);",
    "const e = EASE_MOVE; const FADE_MS = D_SMALL; v.to(1, { ms: D_SURFACE }); el.animate(k, { duration: CARD_IN_MS }); fadeRate(D_SMALL); const WAIT_MS = 600; const c = clock.hitchCap(MOTION_HITCH_MS);"],
  ['raw-time', 'src/ui/x.ts', 'const t = performance.now(); setTimeout(f, 1);', 'const t = clock.now(); // performance.now()\nconst o = { setTimeout: 1 };'],
  ['layout-read', 'src/ui/x.ts', 'const r = el.getBoundingClientRect(); const w = el.offsetWidth; const c = el.clientHeight; const t = list.scrollTop;',
    'const r = readBox(el); const w = readMetric(el, "offsetWidth");'],
  ['layout-read-in-frame', 'src/ui/x.ts', "clock.on('tags', () => { const w = el.offsetWidth; const b = readBox(el); }, 0, { name: 'x' });",
    "const w = el.offsetWidth; clock.on('tags', () => { el.style.transform = `translateX(${w}px)`; }, 0, { name: 'x' });"],
  ['paper-round-twice', 'src/ui/charts/x/frame.ts', 'const t = paperWhole(f1(v));', 'const t = paperOnce(v, c.paper, f1(v));'],
  ['camera-time-copy', 'src/ui/deck/x.ts', 'const DIVE_MS = 1250; sceneApi.goTo(sh, room(), 1100);', 'sceneApi.procedure.pause(sceneApi.goToSlide(sh, room()) + LAND_MS); sceneApi.goTo(sh, r, ms); const LAND_MS = 160;'],
  ['unsafe-cast', 'src/scene/x.ts', 'const a = b as unknown as Rec; const c = d as never;', 'const a = b as Rec; const c = d as unknown;'],
  ['unsafe-cast', 'src/scene/x.ts', 'const e = f as any;', 'const e = f as string;'],
  ['unsafe-cast', 'src/scene/x.ts', 'type Any = any;', 'type Rec = Record<string, unknown>;'],
  ['raw-idle', 'src/scene/x.ts', 'const ric = globalThis.requestIdleCallback; requestIdleCallback(f);', '// requestIdleCallback is the slot\'s\nwhenQuiet(step, { tag: "x" });'],
  ['card-wait-page-time', 'src/ui/cards/CardLayer.tsx', 'const t = clock.after(() => setLate(k), 8000); const n = clock.now();', 'const t = clock.afterReal(() => setLate(k), 8000); const n = clock.nowReal();'],
  ['race-page-time', 'src/ui/x.ts', 'await Promise.race([loaded, new Promise<void>((ok) => clock.after(ok, 4000))]);', 'await Promise.race([loaded, new Promise<void>((ok) => clock.afterReal(ok, 4000))]);\n// (page time: both legs are the page\'s own tweens)\nawait Promise.race([glide, new Promise<void>((ok) => clock.after(ok, 600))]);'],
  ['glsl-tanh-unclamped', 'src/scene/x.ts', 'const f = `float y = tanh(x * 3.0);`;', 'const f = `float y = tanh(clamp(x * 3.0, -15.0, 15.0));`; const g = Math.tanh(x);'],
  ['unnamed-shader', 'src/scene/x.ts', 'const m = new ShaderMaterial({ vertexShader: v, fragmentShader: f });', 'const m = new ShaderMaterial({ name: "x", vertexShader: v }); const n = new ShaderMaterial({ name, vertexShader: v });'],
  ['raw-setparams', 'src/ui/x.ts', "engine().send({ type: 'setParams', params, settle: true });", "sendParams(params, { settle: true }); const m = { type: 'setParam' };"],
  ['use-before-declare', 'src/ui/x.tsx', "function mount() { const put = () => { sizes.clear(); }; put(); const sizes = new Map(); }", "function mount() { const sizes = new Map(); const put = () => { sizes.clear(); }; put(); const later = () => after; const after = 1; return later; }"],
  ['hook-after-return', 'src/ui/x.tsx', "export function Chart({ print }: P) { const a = useRef(0); if (print) { return <svg />; } const rows = useMemo(() => [a], [a]); return <div>{rows}</div>; }",
    "export function Chart({ print }: P) { const a = useRef(0); const rows = useMemo(() => [a], [a]); if (print) { return <svg />; } return <div>{rows}</div>; } function plain(x: number) { if (x) return 1; return useless(x); } const Row = () => { const r = useRef(1); return <i>{r}</i>; };"],
  ['discarded-unsubscribe', 'src/ui/x.ts', "function mount() { useThing.subscribe(run); }", "function mount() { const off = useThing.subscribe(run); return off; } function page() { useThing.subscribe(run); // (lives for the page)\n }"],
  ['canvas-own-loop', 'src/ui/x.tsx', 'export const A = () => <Canvas camera={c}><Scene /></Canvas>;', 'export const A = () => <Canvas frameloop="never"><Scene /></Canvas>;'],
  ['anatomy-through-source', 'src/scene/x.ts', "import { EDGE_PATH_PLANE } from './vessels/paths.ts'; import { REGIONS } from '../decks/hp/regions.ts';", "import { EDGE_PATH_PLANE } from './anatomy/source.ts'; // paths.ts is the source's\nconst s = 'paths.ts';"],
  ['plate-map-literal', 'src/scene/x.ts', 'const y = 556 - u * 300; const g = `vec2(${a}, 556.0 - p.y)`;', 'const y = yPlane(u); const g = `vec2(${a}, ${ORIGIN_PLANE.y.toFixed(1)})`; const t = 5560;'],
  ['swallowed-engine-send', 'src/decks/x.ts', "try { engine().send({ type: 'morph', snap, ms }); } catch { /* not up */ }", "sendEngine({ type: 'morph', snap, ms }); try { await engine().request(m); } catch { return; } engine().send(m);"],
  ['raw-gap', 'src/ui/x.ts', 'const ppg = pv.y.map((v, i) => v - (valueAt(ivc, i) ?? 0)); const h = m.whvp - m.fhvp;', 'const ppg = tenthGap(pv, ivc); const d = day - start; const w = ivcW - 2; const fell = now.fhvp - was.fhvp;'],
  ['hv-blocked-direct', 'src/ui/x.ts', "import { hvBlocked, NOT_MEASURABLE } from '../engine/hales/portal/pressure-cuts.js';", "import { NOT_MEASURABLE } from '../engine/hales/portal/pressure-cuts.js'; import { hvpgNotMeasurable } from '../engine/hv-flag.ts';"],
  // (a namespace import reaches the same rule: the engine's hvpgValid decides, never the parameters)
  ['hv-blocked-direct', 'src/engine/x.ts', "import * as cuts from './hales/portal/pressure-cuts.js'; const nm = (p) => !cuts.hvMeasure(p, 'R').passes;", "const nm = (m) => m.hvpgValid === false;"],
  ['slider-key-by-value', 'src/ui/x.tsx', 'const A = () => cells.map((c) => <SliderCtl key={c.id + d} v={c} />); const B = <input type="range" key={`r${v}`} />;', 'const A = () => cells.map((c) => <SliderCtl key={c.id} v={c} />); const B = <input type="range" key={i} />; const C = <Row key={a + b} />;'],
  ['surface-outside-shell', 'src/ui/x/Card.tsx',
    'const A = () => <section role="dialog" aria-modal="true"><i className="sh-grabbar" /></section>; el.setAttribute(\'role\', \'alertdialog\'); const b = { role: \'menu\' };',
    'const A = () => <Dialog id="reset" size="s" role="alertdialog" label="x"><GrabBar /></Dialog>; const own = t.closest(\'[role="dialog"], [aria-modal="true"]\'); const C = <div role="group" />;'],
  ['opener-literal', 'src/ui/x/Bar.tsx',
    'const A = () => <i data-opens="show" aria-haspopup="menu" aria-expanded={open} />; const B = <i aria-haspopup="dialog" />;',
    'const A = () => <i {...opener(\'show\', open)} />; const B = <i aria-haspopup={OPENER_POPUP} />; const C = <i aria-haspopup="listbox" />;'],
  ['piece-id-literal', 'src/scene/x.ts', "const ids = ['IVC_IS_1', 'PVH_L_2~F:b']; const last = edges.get('ILI_IVC_2');", "const ids = [...piecesOf('IVC_IS'), 'IVC_IS', 'C6']; // (IVC_IS_1 in a comment)\nconst last = lastPieceOf('PVH_L');"],
  ['render-order-literal', 'src/scene/x.ts', 'mesh.renderOrder = 30; m.renderOrder = -1.5;', 'mesh.renderOrder = ORDER.glow; m.renderOrder = organOrder(i) + 1; const o = { renderOrder: 3 };'],
  ['label-layer-clip', 'src/scene/labels/LabelLayer.tsx', "root.style.clipPath = coverClip();", "root.style.opacity = '1'; const o = { clipPath: 'none' };"],
  ['stencil-bit-literal', 'src/scene/x.ts', 'm.stencilRef = 4; m.stencilWriteMask = 2; m.stencilFuncMask = 8;', 'm.stencilRef = STENCIL.VESSEL; m.stencilWriteMask = 0; m.stencilFuncMask = bit;'],
  ['one-sheet-rule', 'src/ui/x/Sheet.tsx',
    "import { Menu } from '../surface/Menu.tsx';\nimport { usesBottomBar } from '../shell/room.ts';\nimport { useThumb } from '../shell/thumb.ts';",
    "import { Menu } from '../surface/Menu.tsx';\nimport { useSurfaceMode } from '../surface/mode.ts';\nimport { zoomPillUp } from '../shell/room.ts';"],
  ['surface-motion-tokens', 'src/ui/treat/X.tsx',
    'const OUT_MS = 320; clock.after(f, 1400); const p = usePresence(open, D_SMALL + 40); el.animate(k, { duration: 240 }); el.animate(k, 180);',
    'const OUT_MS = leaveMs(\'panel\', mode); clock.after(f, DONE_MARK_MS); clock.after(f, 0); const p = usePresence(open, leaveMs(\'menu\', m)); el.animate(k, { duration: D_SMALL * 0.6 });'],
  ['close-icon', 'src/ui/x/Bar.tsx',
    'const A = () => <button onClick={leave}><Icon n="close" />Leave</button>; const B = () => <span className="x" onClick={shut}>×</span>; const C = () => <i>{"✕"}</i>;',
    'const A = () => <CloseX onClose={close} />; const B = () => <span>2 × 3</span>;'],
  ['raw-button', 'src/ui/x/Card.tsx',
    'const A = () => <button type="button" className="go">Go</button>; const b = document.createElement("button");',
    'const A = () => <><Button kind="primary" onClick={go}>Go</Button><Control className="ib" onClick={go} /></>; const b = document.createElement("div");'],
  ['live-surface', 'src/ui/tests/kidney/KidneyPane.tsx',
    'const v = JSON.parse(useEngine((s) => { void s.frames; return JSON.stringify(view(s)); }));',
    "const v = useLiveSel(kidneyShape, shallow); const o = { stringify: 1 }; const s = String(v); const e = useEngine((s) => s.status);"],
  ['live-surface', 'src/ui/case/CaseBar.tsx',
    'const s = useCase(); const c = useCompare();',
    'const at = useCase((s) => s.at); const k = useTick(); const o = { parse: 1 };'],
  ['old-button-class', 'src/ui/x/Pane.tsx',
    'const A = () => <><button type="button" className="btn primary" /><div className={`pressure-switch ${c}`}><button className={on ? "ps-btn on" : "ps-btn"} /></div></>;',
    'const A = () => <><Button kind="primary" className="go" /><Seg className="inst-seg" label="x" value={v} options={o} onChange={f} /><div className="btn-row" /></>;'],
  ['touch-owner-list', 'src/ui/shell/x.ts',
    "const OWN = 'input[type=\"range\"], textarea, [role=\"slider\"]'; const f = (t) => t.closest('button, a[href], select');",
    "import { ownsDrag, OWNS_DRAG } from '../surface/gesture.ts'; const f = (t) => ownsDrag(t) || t.closest(`${OWNS_DRAG}, .sf-layer`); const q = 'button.primary';"],
  ['pointer-capture-through-gesture', 'src/ui/x/Swipe.ts',
    "const down = (e) => { try { el.setPointerCapture(e.pointerId); } catch {} }; const up = (e) => el.releasePointerCapture?.(e.pointerId);",
    "import { capturePointer, uncapturePointer } from '../surface/gesture.ts'; const down = (e) => { capturePointer(el, e.pointerId); }; const up = (e) => uncapturePointer(el, e.pointerId); const a = { setPointerCapture: 1 };"],
  ['track-through-scrub', 'src/ui/x/Strip.tsx',
    'const A = () => <><div ref={track} role="slider" tabIndex={0} onPointerDown={down} /><div role="separator" tabIndex={0} /><div ref={t} role="slider" onKeyDown={keys} /></>;',
    'const A = () => <><div ref={track} role="slider" tabIndex={0} onPointerEnter={enter} onDoubleClick={zoom} /><div role="separator" ref={divider} /><div role="group" onKeyDown={k} /></>;'],
  ['over-time-pane', 'src/ui/x.tsx',
    "import { useTrace } from './trace/store.ts'; const look = { tool: 'scope', label: 'Pressure over time' }; useTests.getState().show('scope'); const A = () => <section data-pane=\"scope\" />;",
    "const look = { tool: 'doppler', label: 'Doppler' }; const slide = { kind: 'scope', open: true }; useTests.getState().show('profile'); const A = () => <section data-pane=\"profile\" />; const mode = 'scope';"],
  ['store-set-state', 'src/ui/x.ts',
    "import { useShell } from './shell/store.ts'; useShell.setState({ sheet: null, dialog: null }); useEngine.setState((s) => ({ tick: s.tick + 1 }));",
    "import { create } from 'zustand'; export const useMine = create<{ n: number }>(() => ({ n: 0 })); useMine.setState({ n: 1 }); useShell.getState().clearOverlays(); this.setState({ a: 1 }); useTests.getState().setState('open'); form.setState({ a: 1 });"],
  ['scene-imports-ui', 'src/scene/labels/x.ts',
    "import { reduced } from '../../ui/a11y/motion.ts'; export { y } from '../../ui/y.ts'; const m = import('../../ui/z.ts'); import type { T } from '../../ui';",
    "import { reduced } from '../../shared/a11y/motion.ts'; import { u } from '../ui-like/x.ts'; const k = import('./ui/x.ts'); import { create } from 'zustand'; export { q } from './store.ts';"],
  ['debug-import', 'src/ui/shell/x.ts',
    "import { cleanExtras } from '../debug/packet/apply.ts'; export { a } from '../../debug/gl-check.tsx'; import { b, type C } from '../debug/audit/judge.ts';",
    "import type { A } from '../debug/audit/judge.ts'; import { type B } from '../../debug/snapshot/types.ts'; const m = import('../debug/mount.ts'); import { f } from '../../shared/debug/flags.ts'; export type { D } from '../debug/x.ts';"],
  ['layer-order', 'src/decks/x.ts',
    "import { useUi } from '../ui/ui-store.ts'; export { s } from '../scene/api.ts'; import { b } from '../boot/spans.ts';",
    "import type { U } from '../ui/ui-store.ts'; const m = import('../scene/api.ts'); import { c } from '../clock/frame.ts'; import { f } from '../clinical/facts.ts'; import { e } from '../engine/index.ts';"],
  ['engine-through-facade', 'src/ui/x.ts',
    "import { PRESETS } from '../engine/hales/portal/scenario.js'; export * from '../engine/hales/core/gap.js'; const m = import('../engine/hales/portal/yours.js');",
    "import type { Metrics } from '../engine/hales/host/protocol.d.ts'; import { PRESETS } from '../engine/model/scenario.ts'; import { a } from './a.ts';"],
  ['shared-imports-up', 'src/shared/x.ts',
    "import { useShell } from '../ui/shell/store.ts'; import { cel } from '../scene/api.ts';",
    "import { clock } from '../clock/frame.ts'; import { a } from './a11y/motion.ts'; import { create } from 'zustand';"],
  ['store-patch-set', 'src/ui/deck/x.ts',
    "useFigure.getState().set({ cards: [] }); const put = useBig.getState().set; useLabels.getState().set({ quiet: true });",
    "const useFigure = create(() => ({})); useBlood.getState().set({ chips: true }); useSettings.getState().set('keys', true); useLabels.getState().named; useBig.getState().toggle('x');"],
  ['root-custom-property', 'src/ui/shell/x.ts',
    "document.documentElement.style.setProperty('--card-occ', '4px'); const root = document.documentElement; root.style.setProperty(name, v); const st = document.documentElement.style; st.setProperty('--x', '1');",
    "document.documentElement.style.setProperty('cursor', 'none'); const own = el.style; own.setProperty('--card-occ', '4px'); const box = card.querySelector('.x') as HTMLElement; box.style.setProperty('--b', '2px'); const a = { root: 1 }; a.root.style.setProperty('--y', '1');"],
  ['raw-colour', 'src/ui/bigtime/x.ts',
    "const a = '#D9731F'; const b = 'rgba(0, 0, 0, .25)'; const c = `box-shadow:0 1px 6px rgba(0,0,0,.25);background:#fff`; const d = [0xd9 / 255, 0x73 / 255, 0x1f / 255, 1];",
    "const a = pal.tok('ot-shunt'); const b = 'var(--shadow-aim)'; const c = `background:var(--surface)`; const id = '#slide-3'; const d = [x / 255, 1]; const e = 'a#b';"],
  ['guessed-text-width', 'src/ui/charts/x/frame.ts',
    'const cw = (t: unknown, f: number, b?: unknown) => String(t).length * f * (b ? 0.6 : 0.56);',
    "import { measure } from '../measure.ts'; const cw = (t: unknown, f: number, b?: unknown) => measure(String(t), f, b ? 700 : 500); const n = rows.length * f;"],
  ['reduced-motion-read', 'src/ui/cards/Roll.tsx',
    "const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; const t = `(prefers-reduced-motion: reduce)`;",
    "import { reduced } from '../a11y/motion.ts'; const reduce = reduced(); const css = '@media (prefers-reduced-motion: no-preference) { }'; // (prefers-reduced-motion: reduce)"],
  ['reduced-motion-skip', 'src/ui/cards/X.tsx',
    "function f(card) { if (typeof card.animate !== 'function' || reduced()) return; glide(card); }",
    "function f(card) { const m = motionFor('resize', 420); if (typeof card.animate !== 'function') return; glide(card, m.ms); if (reduced()) { const g = () => { return 1; }; g(); } }"],
  ['label-number-raw', 'src/scene/circuit/X.tsx',
    "function w(e) { e.val.textContent = '12'; }",
    "function w(e) { showNumber({ cur: e.cur }, '12', e.was); e.name.textContent = 'PV'; }"],
  ['reduced-motion-skip', 'src/scene/lobule/X.ts',
    "class V { reduce = false; step(dt: number) { const k = this.reduce ? 1 : dt / 300; return k; } }",
    "class V { step(dt: number) { const k = dt / motionFor('fade', 300).ms; const on = reduced() ? 'calm' : 'live'; return [k, on]; } }"],
  ['scene-reads-held-metrics', 'src/scene/x.ts', 'const d = f.metrics?.varix?.d; const { metrics } = f; const g = f[\'metrics\'];',
    "const d = figureMetricsOf(f)?.varix?.d; const t = { metrics: 1 }; // lint-ok scene-reads-held-metrics: a number a person reads\nconst k = f.metrics?.lsm;"],
  ['readable-reads-figure-metrics', 'src/ui/x.ts', 'const m = f.figureMetrics; const n = figureMetricsOf(f);', 'const m = f.metrics; const n = tenthOf(m.hvpg);'],
];

for (const [rule, path, bad, good] of CASES) {
  test(`${rule}: a failing source is caught, a passing one is not`, () => {
    assert.ok(lint(path, bad).includes(rule), `${rule} should fire on: ${bad}`);
    assert.ok(!lint(path, good).includes(rule), `${rule} should not fire on: ${good}`);
  });
}

test('@ts-ignore and @ts-nocheck are refused as directives; @ts-expect-error and a mention in a string are not', () => {
  assert.deepEqual(typeSilencers('// @ts-ignore why\nimport x from "y";\n  /* @ts-nocheck */\nfoo(); // @ts-ignore'), [1, 3, 4]);
  assert.deepEqual(typeSilencers('// @ts-expect-error why\nconst s = "// @ts-ignore";'), []);
});

test('every rule has a case here, and the exempt places stay exempt', () => {
  assert.deepEqual([...new Set(CASES.map((c) => c[0]))].sort(), Object.keys(RULES).sort());
  assert.deepEqual(lint('src/clock/frame.ts', 'requestAnimationFrame(f)'), [], 'the clock owns the animation frame');
  assert.deepEqual(lint('src/scene/procedures/kit/proc-anim.js', 'const m = f?.metrics;'), [], 'a catheter monitor prints the settled readings');
  assert.deepEqual(lint('src/ui/tests/x.ts', 'const m = f.metrics;'), [], 'a card reads the held metrics: that is the rule');
  assert.ok(lint('src/scene/labels/x.ts', 'const m = latest.frame.metrics;').includes('scene-reads-held-metrics'), 'a label layer is the scene too');
  assert.ok(lint('src/scene/x.ts', 'let left = Math.min(0.1, Math.max(0, dt)); const d = Math.min(0.1, dtMs / 1000);').filter((r) => r === 'fixed-stall-cap').length >= 1, 'a frame delta capped by a number of its own');
  assert.deepEqual(lint('src/clock/frame.ts', 'performance.now()'), [], 'the clock owns time');
  assert.deepEqual(lint('src/clock/idle.ts', 'requestIdleCallback(f)'), [], 'the slot owns idle time');
  assert.deepEqual(lint('src/ui/layout-snap.ts', 'el.getBoundingClientRect()'), [], 'the layout service reads layout');
  assert.deepEqual(lint('src/scene/anatomy/source.ts', "export { EDGE_PATH_PLANE } from '../vessels/paths.ts';"), [], 'the anatomy source owns the copied courses');
  assert.deepEqual(lint('src/ui/other.ts', 'clock.after(f, 1); clock.now()'), [], 'the card rule is for the card layer only');
  assert.deepEqual(lint('src/engine/host/worker.ts', 'setTimeout(f, 1); requestAnimationFrame(f)'), [], 'the copied engine is not this app');
  // the shells own the surfaces' roles, the one mode rule and the motion tokens; the TIPS views menu is an inline menu; a file that renders no surface may read the bars' layout
  assert.deepEqual(lint('src/ui/surface/Menu.tsx', 'const A = () => <div role="dialog" aria-modal={sheet}><i className="sh-grabbar" /></div>;'), [], 'the shells write the roles and the grab bar');
  assert.deepEqual(lint('src/ui/tests/ir/TipsView.tsx', 'const A = () => <div className="ir-menu" role="menu" />;'), [], 'the TIPS views menu, inline in its pane');
  assert.deepEqual(lint('src/ui/tests/ir/Other.tsx', 'const A = () => <div role="menu" />;'), ['surface-outside-shell'], 'but no other menu');
  assert.deepEqual(lint('src/ui/tests/ir/TipsView.tsx', 'const A = () => <i aria-haspopup="menu" />;'), [], 'the TIPS views list says menu: it is its own inline menu');
  assert.deepEqual(lint('src/ui/tests/ir/Other.tsx', 'const A = () => <i aria-haspopup="menu" />;'), ['opener-literal'], 'but no other control');
  assert.deepEqual(lint('src/ui/shell/Credit.tsx', "import { useThumb } from './thumb.ts';"), [], 'a file that renders no surface may read the bars\' layout');
  assert.deepEqual(lint('src/ui/surface/x.ts', "import { usesBottomBar } from '../shell/room.ts';"), ['one-sheet-rule'], 'nothing in the shells reads an old rule');
  assert.deepEqual(lint('src/ui/surface/mode.ts', "import { THUMB_MQ } from '../shell/thumb.ts';"), [], 'the one rule may name what it replaced');
  assert.deepEqual(lint('src/ui/x/Card.tsx', "import { usePanelShell } from '../surface/wire.ts';\nimport { isThumb } from '../shell/thumb.ts';"), ['one-sheet-rule'], 'usePanelShell renders a panel');
  assert.deepEqual(lint('src/ui/surface/motion.ts', 'export const PREVIEW_HIDE_MS = 220;'), [], 'the surfaces\' named times live in surface/motion.ts');
  // (review 3 Dec, CH-01: the copied files are linted like any file; what they had on 3 Dec is held per file in scripts/lint-js-baseline.json, tests/lint-js-baseline.test.ts)
  assert.deepEqual(lint('src/ui/treat/card-glide.ts', 'el.animate(f, 240);'), ['surface-motion-tokens'], 'the copied files are linted too');
  assert.deepEqual(lint('src/ui/cards/Other.tsx', 'clock.after(f, 1400);'), [], 'the motion rule is for the surfaces');
});

test('a file that does not parse fails the lint instead of being skipped', () => {
  assert.deepEqual(lint('src/scene/x.ts', 'const = ;;'), ['parse-error']);
});

test('the repo has no hit of a strict rule (a rule in TOUCHED_RULES fails only on a line a branch adds or changes)', () => {
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) && !e.name.endsWith('.d.ts') ? [`${dir}/${e.name}`] : []);
  const files = walk('src').map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  // (the once-skipped files are held per file instead: tests/lint-js-baseline.test.ts)
  const { counts, over } = judge((lintFiles(files) as Hit[]).filter((h) => !legacyFile(h.path) && !TOUCHED_RULES.has(h.rule)), {}) as { counts: Record<string, number>; over: string[] };
  assert.deepEqual(over, [], `strict rules with hits: ${over.map((r) => `${r} ${counts[r]}`).join(', ')}`);
  for (const r of TOUCHED_RULES) assert.ok(r in RULES, `${r} is a rule`);
});

test('touched rules: an old hit stands, a hit on a line the branch adds or changes fails, and lint-ok on the line or above it excuses one', () => {
  const text = ['const a = x as unknown as T;', 'const b = 1;', '// lint-ok unsafe-cast: the host hands back a bare object', 'const c = y as unknown as T;', 'const f = 2;', 'const d = z as unknown as T; // lint-ok unsafe-cast: same', 'const g = 3;', 'const e = w as unknown as T;'].join('\n');
  const hits = lintFiles([{ path: 'src/scene/x.ts', text }]) as Hit[];
  assert.deepEqual(hits.map((h) => h.line), [1, 4, 6, 8], 'the rule finds all four');
  const isTouched = (t: Map<string, Set<number> | null>, p: string, n: number) => { const s = t.get(p); return s === null ? true : !!s?.has(n); };
  const textOf = () => text;
  const lines = (t: Map<string, Set<number> | null>) => (touchedHits(hits, t, textOf, isTouched) as Hit[]).map((h) => h.line);
  assert.deepEqual(lines(new Map()), [], 'a file the branch does not touch keeps its old hits');
  assert.deepEqual(lines(new Map([['src/scene/x.ts', new Set([2])]])), [], 'a changed line with no hit on it');
  assert.deepEqual(lines(new Map([['src/scene/x.ts', new Set([1, 4, 6, 8])]])), [1, 8], 'lint-ok on the line above (4) or on the line (6) excuses it');
  assert.deepEqual(lines(new Map([['src/scene/new.ts', null], ['src/scene/x.ts', null]])), [1, 8], 'a new file is all touched');
  assert.deepEqual(touchedHits(hits, null, textOf, isTouched), [], 'when the touched lines are not known the caller reports that, nothing is guessed here');
});

test('import cycles: a loop of value imports is found, a type import or a dynamic import closes none, and src has none (docs/layers.md)', () => {
  const f = (path: string, text: string) => ({ path, text });
  assert.deepEqual(importCycles([f('src/a/x.ts', "import { y } from './y.ts';"), f('src/a/y.ts', "export { x } from './x.ts';"), f('src/a/z.ts', "import { x } from './x.ts';")]), [['src/a/x.ts', 'src/a/y.ts']]);
  assert.deepEqual(importCycles([f('src/a/x.ts', "import { y } from './y.ts';"), f('src/a/y.ts', "import type { X } from './x.ts'; const m = import('./x.ts');")]), []);
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.(tsx?|m?js)$/.test(e.name) && !e.name.endsWith('.d.ts') ? [`${dir}/${e.name}`] : []);
  assert.deepEqual(importCycles(walk('src').map((p) => f(p, readFileSync(p, 'utf8')))), []);
});

test('unresolved merge conflict markers are found, ordinary lines and rulers are not', () => {
  const marks = ['<'.repeat(7) + ' HEAD', '='.repeat(7), '>'.repeat(7) + ' abc123'];
  assert.deepEqual(conflictMarkers(`a\n${marks.join('\n')}\nb`), [2, 3, 4]);
  assert.deepEqual(conflictMarkers('x = a <<<<<<< b;\n// ======== a longer ruler\n  ======='), []);
});

test('long-line: a new line over the limit is caught, existing ones are tolerated, and a file may not gain one', () => {
  const long = `const a = 1; ${'x'.repeat(LONG_LINE)}`;
  const exactly = 'y'.repeat(LONG_LINE);
  const counts = longLines([
    { path: 'src/scene/a.ts', text: `ok\n${long}\n${exactly}\n${long}` },
    { path: 'src/scene/b.ts', text: 'short\n// a comment on its own line' },
    { path: 'src/engine/hales/core/c.ts', text: long },
    { path: 'src/decks/hp/data/hvpg.ts', text: long },
    { path: 'src/ui/strings.generated.ts', text: long },
  ]) as Record<string, number>;
  // (review 3 Dec, CH-01: the copied files and generated data are counted; scripts/lint-js-baseline.json holds their 3 Dec counts)
  assert.deepEqual(counts, { 'src/scene/a.ts': 2, 'src/decks/hp/data/hvpg.ts': 1, 'src/ui/strings.generated.ts': 1 }, 'a line of exactly the limit passes; the copied engine is not counted');
  const touched = new Map<string, Set<number> | null>([['src/scene/a.ts', new Set([2])]]);
  const isTouched = (t: Map<string, Set<number> | null>, p: string, n: number) => { const s = t.get(p); return s === null ? true : !!s?.has(n); };
  const files = [{ path: 'src/scene/a.ts', text: `ok\n${long}\n${exactly}\n${long}\n// lint-ok long-line: a URL\n${long}` }];
  assert.deepEqual((longLinesTouched(files, touched, isTouched) as Array<{ line: number }>).map((h) => h.line), [2], 'only a long line on a changed line fails (line 4 is old)');
  assert.deepEqual((longLinesTouched(files, new Map([['src/scene/a.ts', new Set([2, 4, 6])]]), isTouched) as Array<{ line: number }>).map((h) => h.line), [2, 4], 'lint-ok on the line above excuses line 6');
  assert.deepEqual(longLinesTouched(files, new Map(), isTouched), [], 'a file the branch does not touch');
  assert.deepEqual(longLinesTouched([{ path: 'src/engine/hales/core/c.ts', text: long }], new Map([['src/engine/hales/core/c.ts', null]]), isTouched), [], 'the copied engine is exempt');
});

test('long-line: a clinical fact token counts as the words it prints, so moving a number into the table never makes a line long', () => {
  // (a fact token is longer than its text: the line is judged as the reader sees it)
  const body = (n: number) => `"line": "${'w'.repeat(n)} {fact:nsbb.response.primary} and {fact:csph.hvpg|pill}.",`;
  const fits = LONG_LINE - '"line": "'.length - ' ≥10% and {≥10 mmHg}.",'.length;
  assert.deepEqual(longLines([{ path: 'src/decks/say/x.ts', text: body(fits) }]), {}, 'printed, the line is exactly at the limit');
  assert.deepEqual(longLines([{ path: 'src/decks/say/x.ts', text: body(fits + 1) }]), { 'src/decks/say/x.ts': 1 }, 'one more printed character is a long line');
});

test('raw-radius and raw-shadow: a px corner and a typed shadow are caught, tokens are not, and a stylesheet may not gain one', () => {
  const ok = '.a { border-radius: var(--r-inner); box-shadow: var(--shadow-2), var(--shadow-raised); } .b { box-shadow: none; border-radius: 50%; } .c { border-radius: calc(var(--r-card) - 8px); } .d { border-radius: 0; box-shadow: none !important; }';
  assert.deepEqual(cssShapeOf(ok), {}, 'tokens, none, a percentage, zero and a calc on a token are all fine');
  assert.deepEqual(cssShapeOf('.a { border-radius: 7px; } .b { border-top-left-radius: 3px; border-radius: 0 0 6px 6px; } .c { transition: box-shadow .2s; }'), { 'border-radius': 3 }, 'any corner in px; a transition on box-shadow is not a shadow');
  assert.deepEqual(cssShapeOf('.a { box-shadow: 0 1px 2px rgb(var(--night-rgb) / .12), 0 0 0 .5px var(--hairline); } .b { box-shadow: var(--shadow-3), inset 0 0 0 1px var(--hairline); } /* box-shadow: 0 0 4px red; */'), { 'box-shadow': 2 }, 'a ring or a drop typed out, alone or beside a token; a comment is not counted');
  const files = [{ path: 'src/ui/a.css', text: '.a { border-radius: 7px; box-shadow: 0 1px 2px red; }' }, { path: 'src/ui/styles/tokens.css', text: ':root { --x: 1; } .t { border-radius: 9px; }' }, { path: 'src/ui/tests/kit/cv.css', text: '.b { border-radius: 9px; }' }, { path: 'src/ui/c.css', text: ok }];
  const counts = cssShape(files);
  assert.deepEqual(counts, { 'src/ui/a.css': { 'border-radius': 1, 'box-shadow': 1 } }, 'the token sheet, the held files and clean sheets are not counted');
  assert.deepEqual(judgeCssShape(counts, { 'src/ui/a.css': { 'border-radius': 1, 'box-shadow': 1 } }).over, [], 'the sheet as it stands is inside its fork-point count');
  assert.deepEqual(judgeCssShape({ 'src/ui/a.css': { 'border-radius': 2 } }, { 'src/ui/a.css': { 'border-radius': 1 } }).over.map((o: { kind: string }) => o.kind), ['border-radius'], 'a second px corner fails');
  assert.equal(judgeCssShape({ 'src/ui/new.css': { 'box-shadow': 1 } }, {}).over.length, 1, 'a sheet that is not listed has an allowance of 0');
  assert.equal(judgeCssShape({ 'src/ui/a.css': { 'border-radius': 1 } }, { 'src/ui/a.css': { 'border-radius': 3, 'box-shadow': 1 } }).under.length, 2, 'fewer is a prompt to lower the allowance');
});

test('css well-formedness: a stylesheet cut off mid-rule is caught, comments and strings with brackets are not', () => {
  assert.deepEqual(cssProblems('.a { color: red; }\n@media (x) { .b { top: 0; } }\n'), []);
  assert.deepEqual(cssProblems('/* { ( [ unbalanced in a comment */ .a::after { content: "}{(" ; }'), []);
  // the tail of the file lost, as the record window's stylesheet was: the @media block never closes
  assert.deepEqual(cssProblems('.a { top: 0; }\n@media (prefers-reduced-motion: reduce) { .a { animation: none; } '), [{ line: 2, message: "a '{' that is never closed" }]);
  assert.equal(cssProblems('.a { top: 0; } }').length, 1);
  assert.equal(cssProblems('/* open').length, 1);
});

test('every stylesheet in the repo is well-formed (the build stops at the first that is not)', () => {
  const css: string[] = [];
  const walk = (dir: string): void => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) walk(p); else if (e.name.endsWith('.css')) css.push(p); } };
  walk('src');
  assert.ok(css.length > 20, 'the walk found the stylesheets');
  for (const f of css) assert.deepEqual(cssProblems(readFileSync(f, 'utf8')), [], f);
});

test('reduced-motion-read: the one read lives in src/ui/a11y/, and nothing else in src reads the query', () => {
  assert.deepEqual(lint('src/ui/a11y/motion.ts', "matchMedia('(prefers-reduced-motion: reduce)')"), []);
  assert.deepEqual(lint('src/shared/a11y/motion.ts', "matchMedia('(prefers-reduced-motion: reduce)')"), []);
  assert.ok(lint('src/scene/x.ts', "window.matchMedia('(prefers-reduced-motion: reduce)')").includes('reduced-motion-read'));
});

const RM = (body: string) => `.a { transition: opacity .24s; }\n@media (prefers-reduced-motion: reduce) { ${body} }`;
test('reduced-motion-jump: a fade keeps its time under Reduce Motion; only travel may be set to none or 0s', () => {
  // failing: a transition of anything that is not travel switched off or given no time
  for (const bad of ['.a { transition: none; }', '.a { transition: none !important; }', '.a { transition-property: none; }', '.a { transition-duration: 0s; }', '.a { transition-duration: 0ms !important; }',
    '.a { transition: opacity 0s; }', '.a { transition: transform 0s, opacity 0s linear; }', '.a { transition-property: opacity, transform; transition-duration: 0s; }', '.a { transition: background-color 0s var(--ease); }',
    '.a { animation: none; }', '.a { animation-name: none; }', '.a { animation: crossfade .01s 1.2s backwards; }', '.a { animation-duration: 50ms; }']) {
    assert.equal(reducedMotionJumps(RM(bad)).length >= 1, true, `should fail: ${bad}`);
  }
  // passing: travel named alone, a fade kept or narrowed, a delay removed, the same text outside the block, keyframes, comments
  for (const good of ['.a { transition: transform 0s; }', '.a { transition: translate 0s, scale 0s, rotate 0s; }', '.a { transition-property: translate; transition-duration: 0s; }',
    '.a { transition-property: opacity; }', '.a { transition: opacity var(--d-small) var(--ease); }', '.a { transition-delay: 0s; }', '.a { transform: none; }', '.a { animation-play-state: paused; }', '.a { animation: crossfade var(--d-small) var(--ease) 1.2s backwards; }',
    '@keyframes k { from { opacity: 0; } }', '/* transition: none; */ .a { transform: none; }']) {
    assert.deepEqual(reducedMotionJumps(RM(good)), [], `should pass: ${good}`);
  }
  assert.deepEqual(reducedMotionJumps('.a { transition: none; }'), [], 'outside a reduced-motion block it is not this rule');
  assert.deepEqual(reducedMotionJumps('@media (prefers-reduced-motion: no-preference) { .a { transition: none; } }'), []);
  assert.equal(reducedMotionJumps(`.x{}\n\n${RM('.a { transition: none; }')}`)[0]!.line, 4, 'the line of the declaration');
});

test('reduced-motion-jump: a stylesheet may not have more than it had at the fork point (scripts/fork-counts.mjs)', () => {
  const j = judgeReducedMotion({ 'a.css': 2, 'b.css': 1 }, { 'a.css': 1, 'c.css': 1 });
  assert.deepEqual(j.over.map((o: { path: string }) => o.path).sort(), ['a.css', 'b.css']);
  assert.deepEqual(j.under.map((o: { path: string }) => o.path), ['c.css']);
});

test('focus-ring: an outline that draws a ring is var(--focus), never --accent or a colour of its own', () => {
  assert.deepEqual(focusRingHits('.a:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; } .b { outline: none; } .c { outline: 0; } @media (forced-colors: active) { .d { outline: 2px solid Highlight; } } /* outline: 2px solid red; */'), []);
  assert.equal(focusRingHits('.a { outline: 2px solid var(--accent); }').length, 1);
  assert.equal(focusRingHits('.a { outline: 2px solid #3155D1; } .b { outline-color: var(--accent, currentColor); }').length, 2);
});

test('na-capitals: n/a, N/a and n/A fail; N/A, a path and a URL pass (17 Dec)', () => {
  assert.equal(naSpellingHits("const w = gone ? 'n/a' : v;").length, 1);
  assert.equal(naSpellingHits('.pz-nm::before { content: "N/a"; }').length, 1);
  assert.equal(naSpellingHits('<td>n/A</td>').length, 1);
  assert.deepEqual(naSpellingHits("import { x } from '../action/act.ts'; const w = 'N/A'; // https://a.org/n/a-b"), []);
});

test('css-chevron: a chevron drawn as two rotated borders fails; the family icon, a rule, a box, or a corner that is not turned passes (5 Dec)', () => {
  // the quick-check hint as it was drawn until 4 Dec, and each way of writing the same corner
  assert.equal(borderChevronHits('.h::before { content: \'\'; width: .5em; height: .5em; border: solid currentColor; border-width: 0 2px 2px 0; rotate: 45deg; }').length, 1);
  assert.equal(borderChevronHits('.a { border-right: 2px solid red; border-bottom: 2px solid red; transform: rotate(45deg); }').length, 1);
  assert.equal(borderChevronHits('.a { border-left: 2px solid red; border-top: 2px solid red; transform: translate(1px) rotate(-45deg); }').length, 1);
  assert.equal(borderChevronHits('.a { border-style: solid; border-width: 2px 2px 0 0; rotate: 135deg; }').length, 1);
  assert.equal(borderChevronHits('.a { border: 2px solid red; border-top-width: 0; border-left-width: 0; rotate: 225deg; }').length, 1);
  assert.equal(borderChevronHits('@media (hover: hover) { .a { border-width: 0 2px 2px 0; border-style: solid; rotate: -135deg; } }').length, 1);
  // not a chevron: a rule line, a box, a bracket (opposite sides), a turn that is not a diagonal, a corner that is not turned, nothing drawn
  assert.deepEqual(borderChevronHits('.a { border-top: 1px solid var(--hairline); } .b { border: 1px solid red; } .c { border: 0; rotate: 45deg; }'), []);
  assert.deepEqual(borderChevronHits('.a { border-top: 1px solid red; border-bottom: 1px solid red; rotate: 45deg; } .b { border-left: 2px solid red; border-right: 2px solid red; rotate: 45deg; }'), []);
  assert.deepEqual(borderChevronHits('.a { border-width: 0 2px 2px 0; border-style: solid; rotate: 90deg; } .b { border-right: 2px solid red; border-bottom: 2px solid red; }'), []);
  assert.deepEqual(borderChevronHits('.a { border: 2px solid red; rotate: 45deg; } /* .b { border-width: 0 2px 2px 0; border-style: solid; rotate: 45deg; } */'), []);
  assert.deepEqual(borderChevronHits('.a { rotate: 45deg; } .a::before { border-style: solid; border-width: 0 2px 2px 0; }'), []);
});

test('css-chevron: no stylesheet in src draws a chevron from borders (strict, no allowance)', () => {
  const walkCss = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walkCss(`${d}/${e.name}`) : e.name.endsWith('.css') ? [`${d}/${e.name}`] : []);
  const hits = walkCss('src').flatMap((f) => borderChevronHits(readFileSync(f, 'utf8')).map((h) => `${f}: ${h}`));
  assert.deepEqual(hits, [], 'a chevron is the family icon (<I n="chev-down" className="chev" />), never two turned borders');
});

test('rating-word-own-rate: a tile word coloured through the tile\'s [data-rate] fails; its own [data-rate] passes (UI critique 5 Dec, item 3)', () => {
  assert.equal(ratingWordRateHits('.pz-tile[data-rate="hi"] .pzt-r { color: red; }').length, 1);
  assert.equal(ratingWordRateHits('.app.pz-hi .pz-tile:is([data-rate="ok"], [data-rate="lo"]) .pzt-r { color: green; }').length, 1);
  assert.equal(ratingWordRateHits('.a, .pz-tile[data-rate="mid"] > .pzt-r::before { color: red; }').length, 1);
  assert.deepEqual(ratingWordRateHits('.pz-tile .pzt-r[data-rate="hi"] { color: red; } .pz-tile[data-rate="hi"] .pzt-v { color: red; } .pz-tile .pzt-r { opacity: 1; } /* .pz-tile[data-rate="hi"] .pzt-r { color: red } */'), []);
});

test('rating-word-own-rate: no stylesheet in src colours a tile word through the tile\'s rating (strict, no allowance)', () => {
  const walkCss = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walkCss(`${d}/${e.name}`) : e.name.endsWith('.css') ? [`${d}/${e.name}`] : []);
  assert.deepEqual(walkCss('src').flatMap((f) => ratingWordRateHits(readFileSync(f, 'utf8')).map((h) => `${f}: ${h}`)), []);
});

test('rating-ink: a rating below the high cut-off coloured in a status hue fails; ink, red past the cut-off, and a band\'s fill pass (5 Dec picks 1 and 2)', () => {
  assert.equal(ratingInkHits('.rp-row[data-sev="ok"] .rp-w { color: var(--ok-ink); }').length, 1);
  assert.equal(ratingInkHits('.pz-tile .pzt-r[data-rate="mid"] { font-weight: 600; color: color-mix(in srgb, var(--caution) 55%, white); }').length, 1);
  assert.equal(ratingInkHits('.a[data-tone=ok] h4 { color: var(--ok) }').length, 1);
  assert.equal(ratingInkHits('[data-out="true"] > .dop-v { color: var(--caution-ink); }').length, 1, 'an out-of-range number in amber (10 Dec, pick 1A)');
  assert.deepEqual(ratingInkHits('[data-out="true"] .dop-dev { opacity: 1; }'), []);
  assert.deepEqual(ratingInkHits('.rp-row[data-sev="ok"] .rp-w { color: var(--text-3); } .x[data-sev="danger"] { color: var(--danger-ink); } .pzb-z[data-rate="ok"] { background: var(--ok); } .y[data-rate="mid"] { border-color: var(--caution); }'), []);
});

test('rating-ink: no stylesheet in src colours a rating below the high cut-off in a status hue (strict, no allowance)', () => {
  const walkCss = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'css2d' ? [] : walkCss(`${d}/${e.name}`)) : e.name.endsWith('.css') ? [`${d}/${e.name}`] : []);
  assert.deepEqual(walkCss('src').flatMap((f) => ratingInkHits(readFileSync(f, 'utf8')).map((h) => `${f}: ${h}`)), []);
});

test('store table: every store made has a row naming its file, and every row has its store (13 Dec 2026)', () => {
  const made = [...storesMade('src/ui/a.ts', "import { create } from 'zustand'; export const useA = create<{ n: number }>(() => ({ n: 0 })); const useB = create(() => ({}));"), ...storesMade('src/ui/b.ts', 'const useA = create(() => ({})); const useless = 1; const x = useA.getState();')];
  assert.deepEqual(made.map((s) => `${s.name} ${s.path}`), ['useA src/ui/a.ts', 'useB src/ui/a.ts', 'useA src/ui/b.ts']);
  const doc = '| `useA` | `src/ui/a.ts` | a |\n| `useB` | `src/ui/a.ts` | b |\n| `useA` | `src/ui/b.ts` | c |\n';
  assert.deepEqual(storeTableProblems(made, doc), []);
  assert.equal(storeTableProblems(made, doc.split('\n').slice(1).join('\n')).length, 1, 'a store with no row');
  assert.equal(storeTableProblems(made.slice(0, 2), doc).length, 1, 'a row with no store');
  assert.equal(storeTableProblems(made, doc.replace('src/ui/b.ts', 'src/ui/c.ts')).length, 2, 'a row under another file');
});

test('root-custom-property: the looks, the boot, the screen\'s numbers and the ?safe= edges may write a custom property on <html>; no other file may (13 Dec 2026)', () => {
  const w = "const root = document.documentElement; root.style.setProperty('--x', '1'); document.documentElement.style.setProperty('--y', '2');";
  for (const ok of ['src/looks/looks.ts', 'src/boot/x.ts', 'src/entry.ts', 'src/ui/debug/safe-edges.ts']) assert.deepEqual(lint(ok, w), [], ok);
  assert.deepEqual(lint('src/ui/shell/viewport-watch.ts', "const put = (k, v) => { document.documentElement.style.setProperty(k, v); };   // (the screen's own numbers)"), [], 'the one marked line stands');
  assert.equal(lint('src/ui/cards/CardLayer.tsx', w).filter((r) => r === 'root-custom-property').length, 2);
  assert.equal(lint('src/ui/x.ts', "function put(root: HTMLElement = document.documentElement) { root.style.setProperty('--z', '1'); }").filter((r) => r === 'root-custom-property').length, 1);
});

test('root-has: a :has() on html, body or :root fails, as the subject or as an ancestor of it; the same question asked of an element passes (13 Dec 2026)', () => {
  const bad = [
    'html.thumb-ui:has(.sh-toast[data-on="true"]) .stage-credit { opacity: 0; }',
    'body:has(.pz-jump[data-open]) { overflow: hidden; }',
    ':root:has(dialog[open]) { color-scheme: dark; }',
    '@media (min-width: 600px) { .a, html:not([data-x]):has(.b) { top: 0; } }',
    'html:where(:has(.x)) .y { top: 0; }',
  ];
  for (const css of bad) assert.equal(rootHasHits(css).length, 1, css);
  const good = [
    'html.thumb-ui .app .stage-credit[data-note] { opacity: 0; }',
    '.sh-root:has(.cs-own[data-open="true"]) .zoom-pill { translate: 0 1px; }',
    'body[data-jump] .x:has(> .y) { top: 0; }',
    '.dock-body:has(.swipe-peer) .dock-pane.active { animation: none; }',
    '/* html:has(.x) is how it was: */ .a { top: 0; }',
    ':where(.app):has(.x) .y { top: 0; }',
  ];
  for (const css of good) assert.deepEqual(rootHasHits(css), [], css);
  assert.equal(rootHasHits('.a { top: 0; }\n\nhtml:has(.b) { top: 0; }')[0]!.line, 3);
});

test('root-has: no stylesheet in src asks the page\'s root a :has() question (strict, no allowance)', () => {
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.css') ? [`${d}/${e.name}`] : []));
  for (const f of walk('src')) assert.deepEqual(rootHasHits(readFileSync(f, 'utf8')), [], f);
});

test('wide-has: a :has() on a whole layer (#app/.app, .sh-root, .deck-ui) fails; a mark on it, or the question asked of a small part, passes (19 Dec 2026)', () => {
  const bad = ['.app.thumb:has(#treatCard:not([hidden])) .vdock { opacity: 0; }', ':root .app.thumb:has(.x) .y { top: 0; }', '.sh-root:has(.cs-own[data-open="true"]) .zoom-pill { top: 0; }',
    '.deck-ui:has(.pz-cred) ~ .sh-root .c { top: 0; }', '#app:not(.thumb):has(.x) { top: 0; }', '.nb-stain:has(> #stainSeg[data-fade="off"]) { top: 0; }', '.t:has(.w:not([hidden])) .d { top: 0; }'];
  for (const css of bad) assert.equal(wideHasHits(css).length, 1, css);
  const good = ['.app.thumb.treat-up .vdock { opacity: 0; }', '.app .topbar:has(#viewSeg > .x) .y { top: 0; }', '.app-bar:has(.x) { top: 0; }', '.nb-views:has(> #stainSeg) { top: 0; }', '.nb-stain[data-off] { top: 0; }'];
  for (const css of good) assert.deepEqual(wideHasHits(css), [], css);
  // (every question the sheets asked at the 19 Dec sweep: a fade in the :has(), or a layer asked through a :not() or a list)
  for (const css of ['.app.dock-open:has(#dock.side) .vdock { right: 0; }', '.app.dock-open.tests-grad:not(:has(#dock[data-state="peek"])) .vdock { display: none; }',
    '.deck-ui:is([data-layout="phone"]):has(.pz-cred) ~ .sh-root .stage-credit { opacity: 0; }', '.umenu:has(.um-empty[data-fade="off"]) .um-cols { flex: 1 1 auto; }',
    '.pz-tile:has(.pzb-was:not([hidden])) .pzt-d { visibility: hidden; }', '#app:not(.thumb) .topbar:has(#viewSeg > [data-view="sinusoid"]:not([hidden])) .lg-scale { width: 64px; }']) assert.equal(wideHasHits(css).length, 1, css);
  for (const css of ['.sh-root.sh-root[data-case-own] .zoom-pill { translate: 0 0; }', '.dock-body:has(.swipe-peer) .dock-pane.active { animation: none; }', '.pz .pz-data.has-tool > .pz-dh:has(> .pz-hr:not([data-n="0"])) { top: 0; }',
    '.vdock:has(.readouts.all) { top: 0; }', '.card-head.tabbed[data-tabs="head"] > .card-title { display: none; }']) assert.deepEqual(wideHasHits(css), [], css);
});

test('wide-has: no stylesheet in src asks a layer or a fade a :has() question (strict, every line)', () => {
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.css') ? [`${d}/${e.name}`] : []));
  for (const f of walk('src')) assert.deepEqual(wideHasHits(readFileSync(f, 'utf8')).map((h) => `${f}:${h.line}`), [], f);
});

test('text-cloud: a text-shadow on the teaching card\'s words fails; elsewhere, or none, passes (owner ruling Q13, 3 Dec)', () => {
  assert.equal(textCloud('.pz-text, .pz-data { text-shadow: 0 0 10px red; }').length, 1);
  assert.equal(textCloud('.a {}\n.pz-data { color: red; text-shadow: 0 0 4px red }').length, 1);
  assert.equal(textCloud('.pz-text { color: red; }\n.pz-step { text-shadow: 0 0 4px red; } /* .pz-text { text-shadow: x } */').length, 0);
});

test('a comment that silences ESLint is found (the project has no ESLint: it guards nothing)', () => {
  assert.deepEqual(deadLintDirectives('a();\n// eslint-disable-next-line react-hooks/exhaustive-deps\nuseEffect(f, []);\nb(); // eslint-disable-line no-explicit-any\n/* eslint-disable */\n'), [2, 4, 5]);
  assert.deepEqual(deadLintDirectives("const s = 'not a directive: eslint-disable'; // lint-ok raw-time: why\n"), []);
});

// 17 Dec 2026, the two growth rules (docs/decisions.md): a comment says why in two lines, and a new guard is a case in an existing test file.
const COMMENT = TEXT_RATCHETS.find((r) => r.id === 'comment-lines')!;
const excess = (path: string, text: string): number => (countText(COMMENT, [{ path, text }]) as Record<string, number>)[path] ?? 0;

test('comment-lines: only the lines of a comment run past the second count; code, trailing comments and short runs do not', () => {
  assert.deepEqual(commentRuns('// a\n// b\n// c\ncode();\n// d\n\n// e\n// f\n// g\n// h'), [3, 1, 4]);
  assert.equal(commentExcess('// a\n// b\n'), 0);
  assert.equal(commentExcess('// a\n// b\n// c\n'), 1);
  assert.equal(commentExcess('code(); // a long trailing comment\n// one\n// two\ncode(); // more\n'), 0);
  assert.equal(commentExcess('/**\n * one\n * two\n * three\n */\nfn();'), 3);
  assert.equal(commentExcess('/* a */\n/* b */ x();\n/* c */\n'), 0);
  assert.equal(commentExcess('.a { }\n/* one\n   two */\n.b { }\n/* x */ .c { }\n'), 0);
  assert.equal(commentExcess('// a\n/* b\n c */\n// d\nx();'), 2);
  assert.equal(commentExcess('const url = "https://x"; const g = "/*";\nx();'), 0);
});

test('comment-lines: judged against the file at the fork point: shorter or the same passes, longer fails; engine and copied files are not judged', () => {
  const old: Record<string, number> = { 'src/ui/a.ts': excess('src/ui/a.ts', '// 1\n// 2\n// 3\n// 4\nx();') };
  assert.equal(old['src/ui/a.ts'], 2);
  const same = excess('src/ui/a.ts', '// 1 reworded\n// 2\n// 3\n// 4\nx();\ny();');
  const grown = excess('src/ui/a.ts', '// 1\n// 2\n// 3\n// 4\n// 5\nx();');
  assert.equal(judgeRatchet({ 'src/ui/a.ts': same }, old).over.length, 0);
  assert.equal(judgeRatchet({ 'src/ui/a.ts': grown }, old).over.length, 1);
  assert.equal(judgeRatchet({ 'src/ui/new.ts': excess('src/ui/new.ts', '// 1\n// 2\n// 3\n') }, {}).over.length, 1);   // a new file starts clean
  for (const p of ['src/engine/hales/x.ts', 'src/ui/action/shunt-rules.ts', 'src/ui/x.generated.ts', 'src/ui/x.d.ts', 'docs/x.ts', 'tests/fixtures/x.json']) assert.equal(commentJudged(p), false, p);
  for (const p of ['src/ui/x.ts', 'src/ui/x.css', 'tests/x.test.ts', 'scripts/x.mjs']) assert.equal(commentJudged(p), true, p);
});

test('file-lines: a file over 800 lines may not grow and a new one may not start over; generated, copied, engine and type stubs are not judged', () => {
  const rule = TEXT_RATCHETS.find((r) => r.id === 'file-lines')!;
  const lines = (n: number) => 'x();\n'.repeat(n);
  const at = (path: string, n: number) => (countText(rule, [{ path, text: lines(n) }]) as Record<string, number>)[path] ?? 0;
  assert.equal(at('src/ui/a.ts', 800), 0);
  assert.equal(at('src/ui/a.ts', 850), 50);
  assert.equal(judgeRatchet({ 'src/ui/a.ts': at('src/ui/a.ts', 850) }, { 'src/ui/a.ts': 50 }).over.length, 0);
  assert.equal(judgeRatchet({ 'src/ui/a.ts': at('src/ui/a.ts', 851) }, { 'src/ui/a.ts': 50 }).over.length, 1);
  assert.equal(judgeRatchet({ 'src/ui/new.ts': at('src/ui/new.ts', 801) }, {}).over.length, 1);
  for (const p of ['src/engine/hales/x.ts', 'src/ui/x.generated.ts', 'src/ui/x.copied.js', 'src/ui/x.d.ts', 'tests/x.test.ts']) assert.equal(at(p, 2000), 0, p);
});

test('new-test-file: a new tests/**/*.test.ts must name its feature with a path that exists; old files and other new files are not judged', () => {
  const read = (p: string) => (p.includes('named') ? '// header\n// new-feature: src/ui/cards/\nimport x' : p.includes('bad') ? '// new-feature: nowhere\n' : 'import x\n// late: new-feature: src/ui/\n');
  const exists = (p: string) => p === 'src/ui/cards';
  assert.deepEqual(newTestFileProblems(['tests/named.test.ts', 'tests/sub/named2.test.ts'], read, exists), []);
  assert.equal(newTestFileProblems(['tests/guard.test.ts'], read, exists).length, 1);
  assert.match(newTestFileProblems(['tests/bad.test.ts'], read, exists)[0]!, /not a path in this repo/);
  assert.deepEqual(newTestFileProblems(['tests/helper.ts', 'tests/data.json', 'src/x.test.ts', 'scripts/new.mjs'], read, exists), []);
  assert.equal(newTestFileProblems(['tests/x/y/guard.test.ts'], read, exists).length, 1);
});
