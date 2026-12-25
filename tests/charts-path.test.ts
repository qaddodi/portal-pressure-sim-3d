import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { PATHS, litOf, outcomeOf, readingFor, chipsOf, patientOf, slots, treeBoxes, ortho, mayBreak, layoutParagraph, flow, pathLayout, pathWords, WORST } from '../src/ui/charts/path/model.ts';
import { pathFrame, roundedPts } from '../src/ui/charts/path/frame.ts';
import { pathFingerprint, phoneLayout } from '../src/ui/charts/path/data.ts';
import { pathEntry } from '../src/ui/charts/path/entry.ts';
import { buildFitted } from '../src/ui/charts/fit-frame.ts';
import { scaleFrame, type TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf, eachLook, judge } from './charts-helpers.ts';

const ids = Object.keys(PATHS);

// Numbers from the path-data.js run on the same patients (computed once).
test('the algorithms hold: lit set, outcome, reading and chips of known patients are as expected', () => {
  const run = (of: string, t: Record<string, unknown>) => { const p = patientOf(of, t, null), L = litOf(of, p), o = outcomeOf(of, L); return { p, lit: [...L], o, r: o ? readingFor(of, o, p) : null, chips: chipsOf(of, p) }; };
  const a = run('first-visit', { lsm: 18, plt: 128, bmi: false, ant: false });
  assert.deepEqual(a.lit, ['root', 'b3', 'g2', 'a4']);
  assert.equal(a.r!.head, 'CSPH still open');
  assert.equal(a.r!.why, 'LSM 18 kPa, platelets 128: indeterminate.');
  assert.deepEqual(a.chips, ['LSM 18 kPa', 'Platelets 128']);
  assert.deepEqual(run('first-visit', { lsm: 30, plt: 100 }).lit, ['root', 'b4', 'a6']);
  assert.deepEqual(run('first-visit', { lsm: 8, plt: 200 }).lit, ['root', 'b1', 'a1']);
  const h = run('holdcarv', { held: true, hrs: false });
  assert.deepEqual(h.lit, ['root', 'low']);
  assert.equal(h.r!.head, 'Stay off carvedilol');
  assert.deepEqual(h.chips, ['Carvedilol held', 'SBP 84', 'No HRS-AKI']);
  assert.deepEqual(run('pvtgrid', { r: 'yes', c: 'maj' }).lit, ['root', 'r:yes', 'c:maj', 'cell:yes|maj']);
  assert.equal(run('ladder', { s: 1, rc: false }).r!.head, 'cACLD with CSPH');
  const b = run('bleed', { src: 'ov', cp: 11, active: false, hvpg: 22, ctrl: true, fit: true });
  assert.deepEqual(b.lit, ['root', 'ctrl', 'ptips']);
  assert.equal(b.r!.why, 'Band ligation controlled the bleeding. Child–Pugh C11 is C 10–13, and the patient is a TIPS candidate.');
  assert.deepEqual(b.chips, ['Esophageal or GOV1', 'Child–Pugh C11', 'HVPG 22', 'No active bleeding at the first endoscopy', 'Controlled']);
});

test('the model\'s readings replace the slide\'s own as the tiles print them', () => {
  const p = patientOf('first-visit', { bmi: true }, { lsm: 19.04, plt: 131.6, ssm: 60 }) as Record<string, unknown>;
  assert.deepEqual(p, { lsm: 19, plt: 132, bmi: true, ant: false, ssm: true });
  assert.deepEqual(pathFingerprint({ lsm: 12.5, ssm: null, spleen: { platelets: 140 }, whvp: 18, fhvp: 6 }), { lsm: 12.5, plt: 140, ssm: null, hvpg: 12 });
  assert.equal(pathFingerprint(null), null);
  assert.equal(phoneLayout('phone-portrait') && !phoneLayout('tablet-portrait'), true);
  assert.equal(phoneLayout('desktop') || phoneLayout('phone-landscape'), false);
});

test('Baveno VIII only: no algorithm or reading names Baveno VII, and the source is Baveno VIII (no AASLD flowchart)', () => {
  assert.equal(ids.length, 14);   // (15 were copied: the AASLD rule-of-five chart is retired, scripts/source-edits.mjs RETIRED_PATH_ALGOS)
  for (const id of ids) {
    const s = PATHS[id as keyof typeof PATHS] as { kick: string; label: string };
    assert.match(s.kick, /^Baveno VIII$/, id);
    for (const p of [patientOf(id, null, null), WORST[id as keyof typeof WORST]]) assert.doesNotMatch(pathWords(id, p), /Baveno VII\b(?!I)/, id);
  }
  // and the copied files themselves
  for (const f of [...ids.map((i) => `algos/${i}.generated.js`), 'path-data.generated.js', 'path-cards.generated.js']) {
    assert.doesNotMatch(readFileSync(new URL(`../src/ui/charts/path/${f}`, import.meta.url), 'utf8'), /Baveno VII(?!I)/, f);
  }
});


test('the tree: leaves take slots, the boxes tile the width, a connector goes down, along and down', () => {
  const tree = (PATHS['first-visit' as keyof typeof PATHS] as any).tree;
  const s = slots(tree);
  assert.equal(s.n, 5);
  assert.equal(s.maxd, 3);
  const b = treeBoxes(tree, 700);
  assert.equal(b.get('b1')!.w, 130);   // slot 140, less 10
  assert.equal(b.get('root')!.w, 330);   // ROOT_MAX
  assert.equal(b.get('b1')!.cx, 70);
  assert.deepEqual(ortho(10, 0, 10, 40), [10, 0, 10, 40]);
  const o = ortho(0, 0, 100, 40);
  assert.deepEqual(o.slice(0, 4), [0, 0, 0, 12]);   // r 8: V ym−r (20−8)
  assert.deepEqual(o.slice(-4), [100, 28, 100, 40]);
});

test('line breaking: a break after a space, never inside a number\'s unit, hanging spaces take no width', () => {
  assert.equal(mayBreak(' ', 'a'), true);
  assert.equal(mayBreak('a', 'b'), false);
  assert.equal(mayBreak('/', 'µ', '0'), false);
  assert.equal(mayBreak('-', 'a'), true);
  const r = layoutParagraph([{ text: 'one two three four', weight: 400, size: 12 }], 60);
  assert.ok(r.lines.length >= 2);
  for (const l of r.lines) assert.ok(l.w <= 60.01, `${l.w}`);
  const f = flow([[{ text: 'one two three four', face: 't' }]], 60);
  assert.equal(f.h, r.lines.length * 15);
});

test('the whole chart where every leaf has 104 px, else the small map; the card never changes height with the patient', () => {
  const wide = pathLayout('first-visit', patientOf('first-visit', null, null), 800);
  assert.equal(wide.compact, false);
  assert.ok(wide.tree && wide.tree.boxes.size === 12);
  const narrow = pathLayout('first-visit', patientOf('first-visit', null, null), 800, { phone: true });
  assert.equal(narrow.compact, true);
  assert.ok(narrow.map);
  assert.equal(pathLayout('first-visit', patientOf('first-visit', null, null), 500).compact, true);
  // a live patient keeps room for the tallest reading of every outcome
  const a = pathLayout('first-visit', patientOf('first-visit', { lsm: 8, plt: 200 }, null), 330, { phone: true }), b = pathLayout('first-visit', patientOf('first-visit', { lsm: 18, plt: 128 }, null), 330, { phone: true });
  assert.equal(a.H, b.H);
  // a room smaller than the picture brings the rows closer (the tight layout) at the same size of words
  const t = pathLayout('first-visit', patientOf('first-visit', null, null), 800, { room: wide.H - 1 });
  assert.equal(t.tight, true);
  assert.ok(t.H < wide.H);
});

test('a data card with a room shorter than the chart draws the small map, never a chart that stands past it (shunts slide 5: 624 px in a 768 px window, cut off at the foot)', () => {
  for (const of of ids) {
    const spec = (PATHS as Record<string, { kind: string }>)[of];
    for (const W of [360, 440, 520, 600]) {
      const p = patientOf(of, null, null), full = pathLayout(of, p, W, {}), tight = pathLayout(of, p, W, { room: 1 });
      // the chain: the rows close first, then the small map; the room never makes the card taller
      assert.ok(tight.H <= full.H, `${of} ${W}`);
      const room = Math.max(120, Math.min(tight.H - 1, full.H - 1));
      const L = pathLayout(of, p, W, { room });
      assert.ok(L.H <= full.H, `${of} ${W}`);
      if (full.H > room) assert.equal(L.tight, true, `${of} ${W}: rows closer first`);
      // a tree or card that still does not fit with tight rows gives way to the small map (tool-path.js layout(1, true, tight)), where that is shorter
      if (L.compact && !full.compact) assert.ok(L.H < full.H, `${of} ${W}: the small map is shorter`);
    }
    void spec;
  }
  // the instance from the report: the guideline flowchart at a Mac card's width in a 768 px window (the card's room was ~330 px)
  const big = pathLayout('ascites', patientOf('ascites', { tips: true, lt: true }, null), 560, {});
  const small = pathLayout('ascites', patientOf('ascites', { tips: true, lt: true }, null), 560, { room: 330 });
  assert.ok(small.H < big.H, 'a room shorter than the chart makes the picture shorter');
});

test('the deck hands every data card\'s instrument its room, measured from the card: path, saag and the plane keep inside it', () => {
  const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const body = src('ui/talk/ToolCardBody.tsx'), box = src('ui/talk/ToolCard.tsx'), layer = src('ui/cards/CardLayer.tsx'), room = src('ui/talk/tool-room.ts');
  assert.match(box, /useToolRoom\(\)/, 'the instrument box measures its room');
  assert.match(box, /ToolRoom\.Provider/);
  assert.match(layer, /const cap = slot === 'data' \? \(alone \|\| !\(wordsHit && wordsHit\.h > 0\) \? 0 : plan\.maxH\.data\)/, 'the data card hands its height cap down (once the words are measured)');
  assert.match(layer, /DataCap\.Provider value=\{fp\.cap \?\? 0\}/, 'each card is given the cap it was let in with');
  assert.match(body, /<PathCard[^\n]*room=\{room\}/, 'the path card gets the room');
  assert.match(body, /<SaagCard[^\n]*room=\{room\}/, 'the SAAG card gets the room');
  assert.match(body, /<PlaneCard plane=\{cs\.plane[^\n]*points=\{points\} room=/, 'the plane in a card gets the room');
  assert.match(room, /--pz-room/, 'the stylesheets that read --pz-room get it on the card');
  assert.match(room, /toolRoomOf\(/, 'the arithmetic is the copied tool-room.js');
});

test('the lit path is whole and the rest quiet, in every look: the lit words are full, the others at 70%', () => {
  eachLook((look) => {
    const c = ctxOf(look, 800);
    const f = pathFrame({ of: 'first-visit', patient: patientOf('first-visit', { lsm: 18, plt: 128 }, null) }, c);
    const t = (s: string) => f.shapes.find((x): x is TextShape => x.k === 'text' && x.s === s)!;
    assert.equal(t('CSPH still open').alpha, undefined, look);   // lit
    assert.ok((t('Rules cACLD out').alpha ?? 1) < 1, look);   // not on the path
    assert.ok((t('Rules CSPH in').alpha ?? 1) < 1, look);
    // the lit connector is thicker than a quiet one
    const widths = f.shapes.filter((x) => x.k === 'path' && x.pen).map((x) => (x as { pen: { w: number } }).pen.w);
    assert.ok(Math.max(...widths) > Math.min(...widths), look);
  });
});

test('every algorithm, as the chart, the small map, and (the cards) the wide and small layouts: words 12 px or more, nothing outside the box, in every look at every width', () => {
  eachLook((look) => {
    for (const id of ids) {
      for (const p of [patientOf(id, null, null), WORST[id as keyof typeof WORST]]) {
        for (const [w, d] of [[300, 'phone-portrait'], [330, 'desktop'], [430, 'tablet-portrait'], [800, 'desktop'], [1000, 'desktop']] as const) {
          for (const phone of [false, true]) {
            const f = pathFrame({ of: id, patient: p, opts: { phone } }, ctxOf(look, w, d));
            judge(f, look, { onCard: false });
            assert.ok(f.h > 0 && f.shapes.length > 3, `${id} ${w}`);
          }
        }
      }
    }
  });
});

test('the grid\'s shapes are closed outlines with rounded corners and the pill sits inside the box', () => {
  const sq = roundedPts([[0, 0], [20, 0], [20, 20], [0, 20]], 4);
  assert.ok(sq.length > 8 && sq.every(Number.isFinite));
  assert.ok(Math.min(...sq) >= 0 && Math.max(...sq) <= 20);
  const f = pathFrame({ of: 'pvtgrid', patient: patientOf('pvtgrid', { r: 'yes', c: 'maj' }, null) }, ctxOf('light', 500));
  assert.ok(f.shapes.some((s) => s.k === 'path' && s.closed));
});

test('the registry entry is done and its specimens draw', () => {
  assert.equal(pathEntry.status, 'done');
  assert.ok(pathEntry.specimens.length >= 3);
  for (const s of pathEntry.specimens) judge(s.build(ctxOf('dark', 330)), 'dark', { onCard: false });
});

test('under a card zoom the flowchart is laid out at the screen\'s own width and scaled back: its words stay 12 px on the screen (never 8)', () => {
  const ctx = (w: number, fit: number) => ({ ...ctxOf('light', w), fit });
  const spec = { of: 'holdcarv', patient: { held: false, sbp: 84, hrs: true } };
  const fit = 0.7, W = 480;
  const zoomed = buildFitted((c) => pathFrame(spec, c), ctx(W, fit)), plain = pathFrame(spec, ctx(W, 1));
  const sizes = (f: typeof zoomed) => f.shapes.filter((s) => s.k === 'text').map((s) => (s as { size: number }).size);
  const onScreen = sizes(zoomed).map((z) => z * fit);
  assert.ok(onScreen.length > 5);
  for (const px of onScreen) assert.ok(px >= 11.99, `a word is ${px.toFixed(2)} px on the screen`);
  assert.ok(Math.min(...sizes(plain)) >= 12, 'unzoomed it is unchanged');
  assert.ok(Math.abs(zoomed.w - W) < 1e-6, 'the box keeps the card\'s own width');
  const f2 = scaleFrame({ w: 10, h: 10, label: '', shapes: [{ k: 'text', x: 1, y: 2, s: 'a', size: 12, color: [0, 0, 0, 1], halo: { color: [1, 1, 1, 1], w: 3 } }] }, 2);
  assert.deepEqual((f2.shapes[0] as { size: number; x: number; halo: { w: number } }).halo.w, 6);
  assert.equal(scaleFrame(f2, 1), f2);
});

import { headOnlyOn, readParas as readParas2 } from '../src/ui/charts/path/model.ts';
test('the first-visit path on a phone keeps its verdict headline and drops the explanation (Stiffness 8.2 and 9, Mohammad 24 Nov)', () => {
  assert.ok(headOnlyOn('first-visit', true));
  assert.ok(!headOnlyOn('first-visit', false) && !headOnlyOn('bleed', true));
  const r = { head: 'CSPH still open', why: 'why', next: 'next' };
  assert.equal(readParas2(r, true).length, 1);
  assert.equal(readParas2(r).length, 2);
  const patient = patientOf('first-visit', { lsm: 21, plt: 160 }, null);
  const tall = pathFrame({ of: 'first-visit', patient, opts: { phone: false } }, ctxOf('dark', 392)).h;
  const phone = pathFrame({ of: 'first-visit', patient, opts: { phone: true } }, ctxOf('dark', 392)).h;
  assert.ok(phone < tall - 40, `${phone} vs ${tall}`);
});

test('a phone\'s small map draws tight rows when the card has no room for the loose ones (Treating the cause 7, capture 6ec6d323: 367 px against a room of ~250 left the figure a sliver)', () => {
  for (const id of ['stopcarv', 'bleed', 'ascites', 'gastric', 'secprop', 'pvtdur']) {
    const p = patientOf(id, null, null);
    for (const W of [320, 380]) {
      const loose = pathLayout(id, p, W, { phone: true }), short = pathLayout(id, p, W, { phone: true, room: 200 }), roomy = pathLayout(id, p, W, { phone: true, room: loose.H + 40 });
      assert.equal(loose.compact, true, `${id} ${W}: the phone's map`);
      assert.equal(short.tight, true, `${id} ${W}: tight rows`);
      assert.ok(short.H < loose.H - 20, `${id} ${W}: ${short.H} against ${loose.H}`);
      assert.equal(roomy.H, loose.H, `${id} ${W}: a card with room keeps its loose rows`);
    }
  }
});

// (his 23 Dec ruling on doubtful sentence 13: stopping is not established in a patient who never decompensated)
test('stopping carvedilol: a cured man who never decompensated reaches "CSPH has resolved" and not "may be stopped"', () => {
  const never = patientOf('stopcarv', { hv: 'low', never: true }, null), recomp = patientOf('stopcarv', { hv: 'low' }, null);
  const lit = litOf('stopcarv', never);
  assert.ok(lit.has('res') && !lit.has('stop') && !lit.has('keep'));
  assert.match(readingFor('stopcarv', 'ctx', never)!.head, /not established/);
  assert.ok(litOf('stopcarv', recomp).has('stop'), 'a recompensated patient still may stop');
});

// Owner's ruling L9 (27 Nov 2026, review 3531bdfa A-D16): the answers of a score card (04.10's points, the recompensation checklist) are plain words in a row, not outlined pills. Held over every score
// algorithm, every answer of every row as the patient's, every look, width and the phone layout: no rect of the answer look is drawn, and the lit answer is told by its colour.
test('a score card draws its answers as plain words: no box round an answer, whichever answer is lit, in every look and width', async () => {
  const { patientsOf } = await import('../src/ui/charts/path/path-cards.generated.js');
  const scores = ids.filter((id) => (PATHS[id as keyof typeof PATHS] as { algo?: { kind?: string } }).algo?.kind === 'score');
  assert.ok(scores.length >= 2, `score cards (${scores.join(', ')}): the PSVD score and the recompensation checklist`);
  eachLook((look) => {
    for (const id of scores) {
      const algo = (PATHS[id as keyof typeof PATHS] as { algo: object }).algo;
      for (const w of [300, 360, 500]) for (const phone of [false, true]) {
        for (const p of (patientsOf(algo) as object[]).slice(0, 12)) {
          const f = pathFrame({ of: id, patient: p, opts: { phone } }, ctxOf(look, w, phone ? 'phone-portrait' : 'desktop'));
          const boxes = f.shapes.filter((s) => s.k === 'rect' && (s.r ?? 0) >= 6 && s.h > 12 && s.h < 40 && ((s.pen && s.pen.w > 0) || s.fill));
          assert.equal(boxes.length, 0, `${id} ${look} ${w}${phone ? ' phone' : ''}: a rounded box is drawn round an answer`);
        }
      }
    }
  });
  const gen = readFileSync('src/ui/charts/path/frame.ts', 'utf8');
  assert.match(gen, /if \(o\.look === 'path\.opt'\) continue;/, 'the painter leaves the answer box out');
});

test('with no readings yet, a path that reads the model draws the waiting box at its full height, never the built-in patient', { timeout: 120_000 }, async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { createServer } = await import('vite');
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { PathCard } = await server.ssrLoadModule('/src/ui/charts/path/PathCard.tsx');
    const { ChartEnv } = await server.ssrLoadModule('/src/ui/charts/Chart.tsx');
    const { WAIT_WORDS } = await server.ssrLoadModule('/src/ui/charts/fit.ts');
    const draw = (of: string, patient: object | null, fp: object | null) =>
      renderToStaticMarkup(createElement(ChartEnv.Provider, { value: { print: { w: 360 } } }, createElement(PathCard, { of, patient, fp })));
    const words = (html: string) => [...html.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, '')).join(' ');
    const height = (html: string) => Number(/viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(html)![1]);
    const fp = { lsm: 18, plt: 128, ssm: 40, hvpg: 16, sbp: 117, dbp: 69, map: 85 };
    for (const id of ['first-visit', 'holdcarv', 'bleed', 'stopcarv', 'psvdscope']) {
      const none = draw(id, null, null), read = draw(id, null, fp);
      assert.equal(words(none), WAIT_WORDS, id);
      assert.equal(/aria-label="([^"]*)"/.exec(none)?.[1], `${WAIT_WORDS}.`, `${id}: a screen reader hears no patient either`);
      assert.notEqual(words(read), WAIT_WORDS, id);
      assert.ok(Math.abs(height(none) - height(read)) <= 1, `${id}: ${height(none)} then ${height(read)}`);
    }
    // a path whose numbers are the slide's own reads nothing from the model: it is drawn at once
    for (const [id, patient] of [['ladder', { s: 1 }], ['holdcarv', { held: true, sbp: 84 }], ['pvtocc', { rl: 0 }]] as const) {
      assert.ok(!words(draw(id, patient, null)).includes(WAIT_WORDS), id);
    }
  } finally { await server.close(); }
});
