// The short link (9 Dec, Mohammad: "I want much shorter links if possible"): the code names the preset and only what differs from it, and the figure choices that are not the app's own defaults.
// A short link must open to the IDENTICAL patient the long one did, for every preset and every kind of edit; a link the short form cannot give back exactly stays long; every long link made
// before 9 Dec, and every `?script=` one, still opens as it did.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shareUrl, readShare, sharedParams, sharePayload, shortPayload, paramsDiff, applyDiff, FIGURE_BASE, MAX_SHARE_CHARS, type ShareNow } from '../src/ui/shell/share.ts';
import { encodeShare, parseShare } from '../src/ui/deck/from2d/share-link.js';
import { PRESETS, defaultParams, sanitizeParamsReport } from '../src/engine/hales/portal/scenario.js';
import { FIGURE_FLAGS } from '../src/ui/debug/packet/state.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { BLOOD_DEFAULT } from '../src/scene/blood/options.ts';
import { DEFAULT_LENS } from '../src/scene/lenses/model.ts';
import { UI } from '../src/ui/strings.generated.ts';

const BASE = 'https://qaddodi.github.io/portal-pressure-sim-3d/preview/';
const IDS = UI.presets.map((p) => p.id);
type P = { id: string; group?: string; apply: (p: unknown) => Record<string, any> };
const SHARED = (PRESETS as unknown as P[]).filter((p) => p.group !== 'Yours');
const figure = Object.fromEntries(FIGURE_FLAGS.map((f) => [f, (FIGURE_BASE.figure as Record<string, boolean>)[f]!]));
const fig = { lens: FIGURE_BASE.lens, unit: FIGURE_BASE.unit, labels: FIGURE_BASE.labels, figure };
const now = (id: string, params: unknown, over: Partial<ShareNow> = {}): ShareNow => ({ preset: id, params, view: 'anatomic', sel: null, cam: null, deck: null, fig, vp: { w: 440, h: 836 }, ...over });
const json = (x: unknown) => JSON.parse(JSON.stringify(x));
/** what a reader makes of a link: the full settings tree it puts on the patient */
const opened = (url: string) => { const s = readShare(new URL(url).hash, IDS)!; return { s, params: sharedParams(s.params, defaultParams()).params }; };

test('the figure defaults are the owners (a new switch, lens or unit default moves the link with it)', () => {
  assert.equal(FIGURE_BASE.lens, DEFAULT_LENS); assert.equal(FIGURE_BASE.unit, FIGURE_DEFAULTS.unit); assert.equal(FIGURE_BASE.labels, FIGURE_DEFAULTS.labelLevel);
  assert.deepEqual(Object.keys(FIGURE_BASE.figure).sort(), [...FIGURE_FLAGS].sort());
  for (const k of Object.keys(BLOOD_DEFAULT)) assert.equal(FIGURE_BASE.figure[k], (BLOOD_DEFAULT as Record<string, boolean>)[k]);
});

test('every preset, as it opens: a short link, much shorter than the long one, that opens to the identical settings', () => {
  for (const pr of SHARED) {
    const params = pr.apply(defaultParams());
    const n = now(pr.id, params), url = shareUrl(n, BASE), long = `${BASE}#s=${encodeShare(sharePayload(n))}`;
    assert.equal((parseShare(url.split('#s=')[1]!) as { v: number }).v, 2, `${pr.id} is short`);
    assert.ok(url.length < 220 && url.length * 5 < long.length, `${pr.id}: ${url.length} against ${long.length}`);
    assert.deepEqual(opened(url).params, opened(long).params, pr.id);
    assert.deepEqual(opened(url).params, sanitizeParamsReport(params).params, pr.id);
    assert.equal(opened(url).s.preset, pr.id);
  }
});

test('every preset with edits, a stenosis or closure taken away, and the figure changed, opens to the identical settings as the long link', () => {
  for (const pr of SHARED) {
    const edits: ((p: Record<string, any>) => void)[] = [
      (p) => { p.cirrhosis = 0.84; p.albumin = 3.4; p.albuminSet = true; },
      (p) => { p.tips = { on: true, d: 12 }; p.drugs.carvedilol = true; p.splanchnicTone = 0.85; },
      // what the preset had, taken away: every group it names is emptied
      (p) => { for (const k of ['stenosis', 'occluded', 'occludedBy', 'thrombus', 'customShunts']) p[k] = {}; p.mesocaval = false; p.portocaval = false; p.spontaneous = { C5: false, C6: false }; },
      (p) => { p.occluded = { C5: true }; p.occludedBy = { C5: 'brto' }; p.customShunts = { x: { from: 'PV_TRUNK', to: 'IVC_IS' } }; p.catheter = { vein: 'HV_R', wedged: true }; p.seed = 7; },
    ];
    for (const [i, edit] of edits.entries()) {
      const params = pr.apply(defaultParams()); edit(params);
      const n = now(pr.id, params, { fig: { ...fig, lens: 'flow', labels: 'all', unit: 'voronoi', figure: { ...figure, zones: true, chevrons: false } } });
      const url = shareUrl(n, BASE), long = `${BASE}#s=${encodeShare(sharePayload(n))}`;
      const a = opened(url), b = opened(long);
      assert.deepEqual(a.params, b.params, `${pr.id} edit ${i}`);
      assert.deepEqual(a.params, sanitizeParamsReport(json(params)).params, `${pr.id} edit ${i}: the settings made`);
      assert.deepEqual(a.s.fig, b.s.fig, `${pr.id} edit ${i}: the figure`);
      assert.equal(a.s.preset, pr.id);
    }
  }
});

test('the figure comes back whole from a short link: only what differs rides, and what does not is the app\'s own default, never the reader\'s', () => {
  const params = SHARED[0]!.apply(defaultParams());
  const clean = shortPayload(now(SHARED[0]!.id, params))!;
  assert.deepEqual(clean.f, {}, 'the app\'s own figure names nothing');
  const s = readShare(new URL(shareUrl(now(SHARED[0]!.id, params, { fig: { ...fig, labels: 'all', figure: { ...figure, lymph: false } } }), BASE)).hash, IDS)!;
  assert.deepEqual(s.fig, { lens: FIGURE_BASE.lens, unit: FIGURE_BASE.unit, labels: 'all', figure: { ...figure, lymph: false } });
  // (a link made with no figure at all, as a hand-built one, leaves the reader's figure alone)
  assert.equal(readShare(new URL(shareUrl(now(SHARED[0]!.id, params, { fig: undefined }), BASE)).hash, IDS)!.fig, undefined);
});

test('the view, the pick, the camera and the tool open come back from a short link; a talk names its slide', () => {
  const params = SHARED[3]!.apply(defaultParams());
  const n = now(SHARED[3]!.id, params, { view: 'lobule', sel: { type: 'organ', id: 'liver', lobe: 'L' }, cam: { orbit: 3, k: 2, x: 40, y: -20 }, fig: { ...fig, sheet: 'show' }, vp: { w: 1440, h: 900 } });
  const s = readShare(new URL(shareUrl(n, BASE)).hash, IDS)!;
  assert.equal(s.view, 'lobule'); assert.deepEqual(s.sel, { type: 'organ', id: 'liver', lobe: 'L' }); assert.deepEqual(s.cam, { orbit: 3, k: 2, x: 40, y: -20 });
  assert.deepEqual(s.camFrom, { w: 1440, h: 900 }); assert.equal(s.fig!.sheet, 'show');
  assert.equal(readShare(new URL(shareUrl(now(SHARED[3]!.id, params, { view: 'circuit' }), BASE)).hash, IDS)!.view, 'circuit');
  const t = readShare(new URL(shareUrl(now(SHARED[3]!.id, params, { deck: { id: 'ascites', slide: 7, slideId: 'balance' } }), BASE)).hash, IDS)!;
  assert.deepEqual(t.talk, { id: 'ascites', slide: 6, slideId: 'balance' }); assert.equal(t.sel, undefined); assert.equal(t.fig, undefined);
  assert.deepEqual(readShare(new URL(shareUrl(now(SHARED[3]!.id, params, { deck: { id: 'hvpg', slide: 1 } }), BASE)).hash, IDS)!.talk, { id: 'hvpg', slide: 0 });
});

test('what the short form cannot give back exactly stays long: a patient made on one device, a setting the diff cannot name, a partial tree', () => {
  const p = defaultParams();
  for (const n of [now('yours-ab12', p), now('healthy', { ...p, 'a.b': 1 }), now('healthy', { cirrhosis: 0.4 }), now('no-such-preset', p)]) {
    assert.equal(shortPayload(n), null, n.preset);
    assert.equal((parseShare(shareUrl(n, BASE).split('#s=')[1]!) as { v: number }).v, 1);
  }
});

test('a link made before 9 Dec (the long form, whole settings) still opens exactly as it did, and the same patient as its short twin', () => {
  const params = SHARED.find((p) => p.id === 'healthy')!.apply(defaultParams()); params.tips = { on: true, d: 8 };
  const longOld = `${BASE}#s=${encodeShare({ v: 1, preset: 'healthy', params, view: 'anatomic', x: { lens: 'pressure', unit: 'classic', labels: 'all', figure } })}`;
  const short = shareUrl(now('healthy', params, { fig: { ...fig, labels: 'all' } }), BASE);
  assert.ok(short.length * 8 < longOld.length, `${short.length} against ${longOld.length}`);
  assert.deepEqual(opened(short).params, opened(longOld).params);
  assert.deepEqual(opened(short).s.fig, opened(longOld).s.fig);
  assert.equal(opened(longOld).s.preset, 'healthy');
  // (a link from the 2D app: v 1, a partial patch)
  assert.deepEqual(readShare(`#s=${encodeShare({ v: 1, preset: 'healthy', params: { cirrhosis: 0.4 }, view: 'anatomic' })}`, IDS), { preset: 'healthy', params: { cirrhosis: 0.4 }, view: 'anatomic' });
});

test('a link anyone can edit: no prototype keys, no deep or endless paths, an unknown preset says so', () => {
  const code = (o: unknown) => `#s=${encodeShare(o)}`;
  // (12 Dec 2026 outside review M7: a diff with a path the reader cannot place is not read at all, it is no longer trimmed and opened as a patient the link did not name)
  for (const bad of ['__proto__.polluted', 'constructor.prototype.x', 'a.b.c.d.e.f.g.h.i', '']) assert.equal(readShare(code({ v: 2, p: 'healthy', d: { [bad]: 1, 'tips.on': true } }), IDS), null, `path "${bad}"`);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal((readShare(code({ v: 2, p: 'healthy', d: { 'tips.on': true } }), IDS)!.params as Record<string, any>).tips.on, true);
  assert.equal(readShare(code({ v: 2, p: 'healthy', d: Object.fromEntries(Array.from({ length: 401 }, (_, i) => [`k${i}`, 1])) }), IDS), null, 'more settings than a link ever names');
  assert.equal(readShare(code({ v: 2, p: 'not-a-patient', d: { 'tips.on': true } }), IDS)!.missing, 'not-a-patient');
  assert.equal(readShare(code({ v: 2, d: {} }), IDS), null, 'a short code with no patient is no link');
  assert.equal(readShare(code({ v: 2, p: '' }), IDS), null);
  assert.equal(readShare(code({ v: 2, p: 'healthy', d: 'x' }), IDS), null, 'a diff that is not an object');
  assert.deepEqual(paramsDiff({ a: { b: 1, c: 2 }, z: 1 }, { a: { b: 1 }, z: 1 }), { a: { b: 1 } }, 'a setting taken away names the whole group');
  assert.deepEqual(applyDiff({ a: { b: 1 } }, { 'a.b': 2, 'a.c.d': 3 }), { a: { b: 2, c: { d: 3 } } });
});

test('a link that says nothing is not a link: empty, meaningless and oversized codes are not read (12 Dec outside review, M7)', () => {
  const code = (o: unknown) => `#s=${encodeShare(o)}`;
  for (const o of [{}, { v: 1 }, { zzz: 1 }, { v: 2 }]) assert.equal(readShare(code(o), IDS), null, JSON.stringify(o));
  assert.ok(readShare(code({ v: 1, preset: 'healthy' }), IDS), 'a link that names a patient still opens');
  assert.equal(readShare(code({ v: 2, p: 'healthy', d: {}, junk: 'x'.repeat(100000) }), IDS), null, 'a 100,000-character extra is not read in full');
  // the longest link the app itself can make fits under the limit, with room (the measured worst case is 29,456 characters)
  const big = { v: 1, preset: 'healthy', params: { junk: Object.fromEntries(Array.from({ length: 1500 }, (_, i) => [`edge${i}`, 0.5])) } };
  assert.ok(encodeShare(big).length < MAX_SHARE_CHARS, `${encodeShare(big).length} chars is under the limit`);
  assert.ok(readShare(code(big), IDS), 'a large but real link reads');
});
