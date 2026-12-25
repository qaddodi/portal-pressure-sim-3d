// Every state a share link should carry survives encode -> decode in a clean state (no storage, no stores), and the lists that name the figure's state cannot drift from their owners:
// a new Show switch, lobule unit or Figure field that the link does not carry fails here (the 8 Dec bug: "Detailed neighbours" and the lobule unit were dropped, the lens left out
// at its default, and the hand's pan, in canvas px, was read on another screen as if it were the same size).
import test from 'node:test';
import assert from 'node:assert/strict';
import { shareUrl, readShare, courseOf, cleanCourse, type ShareNow } from '../src/ui/shell/share.ts';
import { FIGURE_FLAGS, UNIT_IDS } from '../src/ui/shell/share-state.ts';
import { BLOOD_SWITCHES, LAYER_SWITCHES } from '../src/ui/shell/figure-switch.ts';
import { UNIT_IDS as SCENE_UNITS } from '../src/scene/lobule/geometry.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { defaultParams } from '../src/engine/hales/portal/scenario.js';
import { UI } from '../src/ui/strings.generated.ts';

const IDS = UI.presets.map((p) => p.id);
const hash = (n: ShareNow) => new URL(shareUrl(n, 'https://example.org/preview/')).hash;

test('the link names every figure switch and every lobule unit the app has', () => {
  assert.deepEqual([...FIGURE_FLAGS].sort(), [...BLOOD_SWITCHES, ...LAYER_SWITCHES].sort());
  assert.deepEqual([...UNIT_IDS], [...SCENE_UNITS]);
});

test('every Figure field of the shell is either a link field or listed here as one the link does not carry', () => {
  const carried = new Set<string>([...FIGURE_FLAGS, 'unit', 'labelLevel']);
  for (const k of Object.keys(FIGURE_DEFAULTS)) assert.ok(carried.has(k), `Figure.${k} is not in the share link`);
});

test('each switch on, each unit, the default lens and the screen it was made on come back from a clean read', () => {
  for (const flag of FIGURE_FLAGS) for (const on of [true, false]) {
    const figure = Object.fromEntries(FIGURE_FLAGS.map((f) => [f, f === flag ? on : !on]));
    const s = readShare(hash({ preset: 'csph', params: defaultParams(), view: 'lobule', sel: null, cam: null, deck: null, fig: { lens: 'pressure', labels: 'all', figure } }), IDS)!;
    assert.deepEqual(s.fig!.figure, figure, flag);
    assert.equal(s.fig!.lens, 'pressure'); assert.equal(s.fig!.labels, 'all'); assert.equal(s.view, 'lobule');
  }
  for (const unit of SCENE_UNITS) assert.equal(readShare(hash({ preset: 'csph', params: defaultParams(), view: 'lobule', sel: null, cam: null, deck: null, fig: { unit } }), IDS)!.fig!.unit, unit);
  const s = readShare(hash({ preset: 'csph', params: defaultParams(), view: 'anatomic', sel: null, cam: { orbit: 3, k: 2, x: 120, y: -40 }, deck: null, vp: { w: 1440, h: 900 } }), IDS)!;
  assert.deepEqual(s.camFrom, { w: 1440, h: 900 });
  assert.deepEqual(s.cam, { orbit: 3, k: 2, x: 120, y: -40 });
});

// ── the whole state, end to end (8 Dec: "Copy link" must reopen the exact scenario the hand-built TIPS links did) ──
import { loadShared, sharePayload, type ShareDeps } from '../src/ui/shell/share.ts';
import { deepMerge } from '../src/engine/hales/portal/scenario.js';
import { EDGES, NODES } from '../src/engine/hales/portal/topology.js';

function app(patient: Record<string, unknown>) {
  const st: { params: unknown; view: string; sel: unknown; cam: unknown } = { params: patient, view: 'anatomic', sel: null, cam: null };
  const d: ShareDeps = {
    loadPatient: async () => { st.params = structuredClone(patient); return true; }, currentParams: () => st.params, setParams: (p) => { st.params = p; },
    view: () => st.view as never, goToView: (v) => { st.view = v; }, select: (s) => { st.sel = s; }, setCamera: (c) => { st.cam = c; }, say: () => {},
  };
  return { d, st };
}

test('every setting comes back exactly, also the ones the patient began with and the learner took away', async () => {
  // the patient begins with a narrowed IVC, a closed collateral and a custom shunt; the learner removed all three and turned the TIPS on
  const patient = defaultParams() as Record<string, any>;
  patient.stenosis = { IVCS_RA: 0.6 }; patient.occluded = { C5: true }; patient.occludedBy = { C5: 'brto' }; patient.customShunts = { x: { from: 'PV_TRUNK', to: 'IVC_IS' } };
  const scenario = defaultParams() as Record<string, any>;
  scenario.cirrhosis = 0.84; scenario.tips = { on: true, d: 8 }; scenario.albumin = 3.4; scenario.albuminSet = true; scenario.drugs.carvedilol = true;
  const hashOf = new URL(shareUrl({ preset: 'csph', params: scenario, view: 'anatomic', sel: null, cam: null, deck: null }, 'https://example.org/preview/')).hash;
  const { d, st } = app(patient);
  assert.ok(await loadShared(readShare(hashOf, IDS)!, d));
  assert.deepEqual(st.params, JSON.parse(JSON.stringify(scenario)));
});

test('a partial link is still a patch on the patient it names', async () => {
  const patient = defaultParams() as Record<string, any>; patient.stenosis = { IVCS_RA: 0.6 };
  const { d, st } = app(patient);
  await loadShared({ preset: 'csph', params: { cirrhosis: 0.4 } }, d);
  assert.deepEqual(st.params, deepMerge(patient, { cirrhosis: 0.4 }));
});

test('a pick keeps its lobe, zone and lobule part; a node and a vessel come back; the camera, view and sheet come back', () => {
  const picks = [
    { type: 'organ', id: 'liver', lobe: 'L', zone: 'sin' }, { type: 'organ', id: 'liver', lobe: 'R' }, { type: 'lobule', part: 'sinusoid', zone: 2 }, { type: 'lobule' },
    { type: 'edge', id: EDGES[0]!.id }, { type: 'node', id: NODES[0]!.id },
  ] as const;
  for (const sel of picks) {
    const s = readShare(hash({ preset: 'csph', params: defaultParams(), view: 'anatomic', sel: sel as never, cam: { orbit: -4.5, k: 1.5, x: 10, y: -20 }, deck: null, fig: { lens: 'flow', sheet: 'show' } }), IDS)!;
    assert.deepEqual(s.sel, sel);
    assert.deepEqual(s.cam, { orbit: -4.5, k: 1.5, x: 10, y: -20 });
    assert.equal(s.fig!.lens, 'flow'); assert.equal(s.fig!.sheet, 'show');
  }
});

test('the link names nothing the model\'s own sanitizer would change: a link made from clean settings opens with no "out of range" note', async () => {
  const p = defaultParams() as Record<string, any>; p.cirrhosis = 0.84; p.tips = { on: true, d: 8 };
  const said: string[] = [];
  const { d } = app(defaultParams() as never);
  await loadShared(readShare(hash({ preset: 'csph', params: p, view: 'anatomic', sel: null, cam: null, deck: null }), IDS)!, { ...d, say: (t) => { said.push(t); } });
  assert.deepEqual(said, []);
  assert.equal(sharePayload({ preset: 'csph', params: p, view: 'anatomic', sel: null, cam: null, deck: null }).params, p);
});

test('in a talk, the learner\'s changes ride in the link and come back over the slide\'s own settings', async () => {
  const { sharedParams } = await import('../src/ui/shell/share.ts');
  const slide = defaultParams() as Record<string, any>; slide.cirrhosis = 0.7; slide.stenosis = { IVCS_RA: 0.6 };
  const edited = structuredClone(slide); edited.cirrhosis = 0.84; edited.stenosis = {}; edited.drugs.carvedilol = true;
  const u = shareUrl({ preset: 'csph', params: edited, view: 'anatomic', sel: null, cam: null, deck: { id: 'hvpg', slide: 4, slideId: 'x' } }, 'https://example.org/preview/');
  assert.ok(u.startsWith('https://example.org/preview/#s=') && !u.includes('?'));
  const s = readShare(new URL(u).hash, IDS)!;
  assert.deepEqual(s.talk, { id: 'hvpg', slide: 3, slideId: 'x' });
  assert.deepEqual(sharedParams(s.params, slide).params, JSON.parse(JSON.stringify(edited)));
  // a link made with no changes leaves the slide's settings as they are
  const same = readShare(new URL(shareUrl({ preset: 'csph', params: slide, view: 'anatomic', sel: null, cam: null, deck: { id: 'hvpg', slide: 4 } }, 'https://example.org/')).hash, IDS)!;
  assert.deepEqual(sharedParams(same.params, slide).params, JSON.parse(JSON.stringify(slide)));
});

test('a link says a course only where the settings cannot say it all, and an edited address cannot make one up', () => {
  const p = defaultParams() as Record<string, any>;
  const still = { loaded: p, origin: p, back: null, steps: [] };
  assert.equal(courseOf(undefined, 0, still), undefined, 'a patient on day 0 with no action keeps the link it had');
  assert.deepEqual(courseOf(undefined, 30, still), { at: 30 });
  assert.deepEqual(courseOf('hist-ascites', 150, still), { at: 150, h: 'hist-ascites' });
  // two changes on one day are one step; an action keeps its place; a Valsalva is over in seconds and is left out
  const on = (patch: object) => ({ ...p, drugs: { ...p.drugs, ...patch } });
  const c = courseOf(undefined, 30, { ...still, steps: [{ d: 0, set: on({ carvedilol: true }) }, { d: 0, set: on({ carvedilol: true, octreotide: true }) },
    { d: 30, act: { kind: 'valsalva' } }, { d: 30, act: { kind: 'band' } }] })!;
  assert.deepEqual(c.j, [{ d: 0, s: { 'drugs.carvedilol': true, 'drugs.octreotide': true } }, { d: 30, a: { kind: 'band' } }]);
  const s = readShare(hash({ preset: 'csph', params: p, view: 'anatomic', sel: null, cam: null, deck: null, course: c }), IDS)!;
  assert.deepEqual(s.course, c);
  assert.equal(cleanCourse({ at: 30, h: 'hist-none' }), undefined);
  assert.equal(cleanCourse({ at: 1e9 }), undefined);
  assert.deepEqual(cleanCourse({ at: 5, j: [{ d: 1, a: { kind: 'format' } }, { d: -1, s: {} }, { d: 2, s: { '__proto__.x': 1 } }] }), { at: 5 });
});
