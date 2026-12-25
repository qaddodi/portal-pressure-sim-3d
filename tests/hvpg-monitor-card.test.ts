// Mohammad, 20 Nov: on the HVPG slides (free, wedge, result) the top card showed the pressures alone; the HVPG monitor tracing was missing.
// Root cause: the slice's plates (decks/hvpg.ts) were built from the old copied slide, which has no `tool`, and only some fields of the slide were carried over, so the slide never asked
// for the monitor (`tool: { kind: 'hvpg', catheter: true }`) that the deck gives it. Every slide of every deck that has a tool in the deck must have it here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HVPG_DECK } from '../src/decks/hvpg.ts';
import { DECK as HVPG_BASE } from '../src/decks/hp/data/hvpg.ts';
import { hasToolChart } from '../src/decks/charts.ts';

test('the HVPG slides that have the catheter ask for the monitor', () => {
  for (const id of ['free', 'wedge', 'hvpg']) {
    const s = HVPG_DECK.slides.find((x) => x.id === id)!;
    assert.deepEqual(s.tool, { kind: 'hvpg' }, id);   // (the card reads the rest of it, `catheter: true`, from the copied slide)
    assert.equal((HVPG_BASE.slides.find((x) => x.id === id) as { tool?: { catheter?: boolean } }).tool?.catheter, true, id);
    assert.ok(hasToolChart(s), `${id}: the monitor is a card instrument`);
  }
  assert.equal(HVPG_DECK.slides.find((x) => x.id === 'route')!.tool, undefined, 'the route slide measures nothing yet');
});
test('no slide of the HVPG talk drops an instrument its slide asks for', () => {
  const lost: string[] = [];
  for (const s of HVPG_DECK.slides) {
    const t = (HVPG_BASE.slides.find((x) => x.id === s.id) as { tool?: { kind?: string } } | undefined)?.tool;
    if (t && (s as { tool?: { kind?: string } }).tool?.kind !== t.kind) lost.push(`${s.id} (${t.kind})`);
  }
  assert.deepEqual(lost, []);
});
test('the card layer draws the pressures ladder only for a slide with no instrument, so the monitor is the card', () => {
  const src = readFileSync('src/ui/cards/CardLayer.tsx', 'utf8');
  assert.match(src, /sn\.dslide\?\.ladder && !sn\.dslide\.tool \? <LadderCard/);
});

test('the free and the wedge slide are one card, so the tracing runs on across the Next that inflates the balloon', async () => {
  const { keepData } = await import('../src/ui/cards/keep.ts');
  const { copiedSlideOf } = await import('../src/scene/labels/deck-link.ts');
  const f = (id: string) => { const s = HVPG_DECK.slides.find((x) => x.id === id)!; return { ...s, ...(copiedSlideOf(HVPG_DECK.id, s) ?? {}) } as never; };
  assert.equal(keepData(f('free'), f('wedge')), true, 'free -> wedge keeps the monitor, live');
  assert.equal(keepData(f('wedge'), f('wedge-sinusoid')), false, 'the sinusoid slide after it has its own card (tiles)');
  assert.equal(HVPG_DECK.slides.some((s) => ['free', 'wedge', 'hvpg'].includes(s.id) && s.ladder), false, 'no 3D-only ladder on the instrument slides');
});

test('the tracing starts where the catheter is: carried on from the last slide, else the figure\'s own script time, never a finished picture of a reading still being taken', async () => {
  const { startAt, STEP_T } = await import('../src/ui/talk/hvpg-plan.ts');
  const to = STEP_T.free;
  assert.equal(startAt({ to, carry: 3000, follow: true, figure: 9000, forward: true }), 3000, 'the next slide of the measurement carries on');
  assert.equal(startAt({ to, carry: null, follow: true, figure: 2000, forward: true }), 2000, 'the figure is mid-way: the trace reads as the catheter parks');
  assert.equal(startAt({ to, carry: null, follow: true, figure: to + 5000, forward: true }), to, 'a figure past the reading (a jump): the finished tracing');
  assert.equal(startAt({ to, carry: null, follow: true, figure: null, forward: false }), to, 'no catheter on the figure: the finished tracing');
});

// Mohammad, 25 Nov: "the monitor should not show the 11.1 HVPG yet, until we actually do the math on screen".
// Root cause: HVPG_SCRIPT.status read the HVPG whenever the tracing was not running, so a card held at the end of the wedge (STEP_T.wedge = T.result) showed it before the bracket from the free to the
// wedged level (the subtraction) was drawn; and the headline's words changed in one frame. Now it reads the HVPG only from T.sum, and eases in. The same script draws the talk card, the slide card and the IR pane.
test('the HVPG headline waits for the subtraction on the trace, and eases in', async () => {
  const { hvpgFrame } = await import('../src/ui/tests/ir/hvpg.ts');
  const { T, newWave } = await import('../src/ui/tests/kit/hvpg-clock.js');
  const { STEP_T } = await import('../src/ui/talk/hvpg-plan.ts');
  const v = { fhvp: 5.2, whvp: 16.3, hvpg: 11.1 };
  const draw = (t: number, running: boolean) => {
    const f = hvpgFrame({}, { ph: 'run', t, v, blocked: false, running, wave: newWave() }, 420, 230, 'x');
    return (f.shapes.filter((s) => s.k === 'text') as unknown as { s: string; color: number[] }[]).map((s) => ({ s: s.s, a: s.color[3]! }));
  };
  const has = (t: number, running: boolean, w: string) => draw(t, running).some((x) => x.s === w);
  for (const running of [false, true]) {
    assert.equal(has(STEP_T.wedge, running, '11.1'), false, `held at the wedge reading (running ${running}): no HVPG number yet`);
    assert.equal(has(T.sum - 1, running, '11.1'), false, 'until the result time');
    assert.equal(has(T.sum - 1, running, '16.3'), true, 'the wedge reading stands in the headline');
  }
  // (a reading stands once, rec 76, 1 Dec 2026: the HVPG's number is the tag on the subtraction's bracket, nearest the trace; the headline keeps the word)
  assert.equal(draw(T.sum, false).some((x) => x.s === 'HVPG 11.1' && x.a < 0.1), true, 'the HVPG starts at nothing');
  assert.equal(draw(T.sum + 225, false).some((x) => x.s === 'HVPG 11.1' && x.a > 0 && x.a < 1), true, 'part way: the HVPG eases in');
  assert.equal(draw(T.sum + 225, false).some((x) => x.s === '11.1'), false, 'the headline does not say it again');
  assert.equal(draw(T.sum + 225, false).some((x) => x.s === '16.3' && x.a > 0 && x.a < 1), true, 'while the wedge reading eases out');
  assert.equal(draw(STEP_T.result, false).some((x) => x.s === 'HVPG 11.1' && x.a === 1), true, 'the finished tracing: the HVPG, whole');
});

test('with no readings yet the card is the monitor\'s empty box at its height, never a tracing of zeros', { timeout: 120_000 }, async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { createServer } = await import('vite');
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { HvpgTool } = await server.ssrLoadModule('/src/ui/talk/HvpgTool.tsx');
    const draw = (fp: object | null) => renderToStaticMarkup(createElement(HvpgTool, { fp, cath: undefined, catheter: false, forward: true }));
    const none = draw(null), read = draw({ fhvp: 5.2, whvp: 16.3, hvpg: 11.1 });
    const box = (html: string) => /<div class="chart-box hvpg-box" style="[^"]*"/.exec(html)?.[0];
    const holds = (html: string) => ({ waiting: /data-chart-waiting/.test(html), monitor: /data-chart=""/.test(html), steps: /class="mon-steps"/.test(html), zero: /0\.0/.test(html) });
    assert.ok(box(none) && box(none) === box(read), 'the same box, the same height');
    // (the readings' row stands while waiting too, so nothing moves when they come)
    assert.deepEqual(holds(none), { waiting: true, monitor: false, steps: true, zero: false });
    assert.deepEqual([holds(read).waiting, holds(read).monitor, holds(read).steps], [false, true, true]);
  } finally { await server.close(); }
});
