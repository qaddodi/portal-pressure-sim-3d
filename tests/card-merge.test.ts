// Rec 80 (owner, 1 Dec 2026: every rec of /mnt/project-files/reviews/2026-12-01-cards-opus-first-principles/RECS.md approved): fewer cards that say the same thing, and rec 81, "Beat by beat".
//   a. the Stiffness bar is FibroScan's foot and Spleen stiffness is FibroScan with Organ set to Spleen on its back: FibroScan is kept;
//   b. Where the blood goes and Where the liver's blood comes from are FlowsCard's two views: one card, its back "Show: Where it goes / Where it comes from";
//   c. the HVPG and PPG ladder with one patient is Pressure along the circuit's stations again: it stays on its slides (the six-case grid);
//   d. the five path cards are one Baveno VIII path card: its face the path the patient on screen is on, its back any of them.
// Held, node only: nothing a merged card showed is lost (each old card's picture is a setting of the card it went into); the path rule picks each path from that path's own algorithm; the
// path card never changes size when the patient moves it from one path to another (every width, the phone's map and the whole chart); a card kept pinned under an old id comes back as its
// card with its back set to what it showed; slides are untouched (they name their own view or path); the backs read and write the one tune path.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARD_IDS, HAS_BACK, MERGED, nameOf, REGISTRY } from '../src/ui/widgets/catalogue-list.ts';
import { DEFAULT_TUNE, keptPins } from '../src/ui/widgets/store.ts';
import { createServer } from 'vite';
import { LIVE_PATHS, livePathOf, livePatientOf, patientOf, litOf, outcomeOf, readingFor, chipsOf, type LiveFacts } from '../src/ui/charts/path/model.ts';
import { pathFrame } from '../src/ui/charts/path/frame.ts';
import { ctxOf } from './charts-helpers.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const F = (o: Partial<LiveFacts> = {}): LiveFacts => ({ grade: 0, diur: false, rate: 0, carv: false, ...o });
const fp = (o: Record<string, number | null> = {}) => ({ lsm: 18, plt: 120, ssm: 40, asc: 0, clot: 0, tipsFlow: null, sbp: 118, dbp: 70, map: 86, ...o });

test('every merged card has a home that shows what it showed, and no old id is still a card', () => {
  for (const [old, m] of Object.entries(MERGED)) {
    assert.ok(!(CARD_IDS as readonly string[]).includes(old), `${old} is no longer a gallery card`);
    assert.ok(CARD_IDS.includes(m.into), `${old} goes into ${m.into}, a card`);
  }
  assert.deepEqual(Object.keys(MERGED).sort(), ['ascites', 'holdcarv', 'inflow', 'ladder', 'pvtocc', 'spleen', 'stiffness', 'stopcarv']);
  // (the merges themselves, not a count: new cards land beside these from other recs; cards-registry.test.ts holds the gallery's full list)
  const into = new Set(Object.values(MERGED).map((m) => m.into));
  assert.deepEqual([...into].sort(), ['fibroscan', 'flows', 'path', 'profile']);
  for (const id of into) assert.equal(CARD_IDS.filter((c) => c === id).length, 1, `${id}: one card`);
  // a: the bar and the spleen are FibroScan's: the pane draws the stiffness bar under the map for the organ its back chose, with the platelets on the liver and the note
  const fibro = read('src/ui/tests/fibro/FibroPane.tsx');
  assert.match(fibro, /<StiffCard lsm=\{[^}]+\} plt=\{organ === 'liver'[^}]+\} organ=\{organ\} ctx=\{r\.ctx\} note=\{!isSlide && !noteAside\} \/>/);
  assert.match(read('src/ui/widgets/instruments.tsx'), /case 'fibroscan': pane = <LazyBoundary height=\{plot\}><FibroPane \{\.\.\.p\} organ=\{organ\} \/>/);
  // b: the blood card draws FlowsCard's portal or inflow view by its back's choice
  const cat = read('src/ui/widgets/catalogue.tsx');
  assert.match(cat, /<FlowsCard of=\{show === 'comes' \? 'inflow' : 'portal'\}/);
  // c: the ladder's stations (PV to RA) are Pressure along the circuit's
  assert.equal(MERGED.ladder!.into, 'profile');
  // d: the path card draws any of the five live paths; the backs that hold the views
  assert.match(cat, /<PathCard of=\{of\} patient=\{p\} fp=\{fp\} stand=\{LIVE_PATHS\} \/>/);
  assert.ok(HAS_BACK.includes('flows') && HAS_BACK.includes('path') && HAS_BACK.includes('fibroscan'));
  assert.deepEqual([...LIVE_PATHS], ['first-visit', 'ascites', 'pvtocc', 'stopcarv', 'holdcarv']);
});

test('the path card\'s face is the path the patient is on, each read from its own algorithm (docs/approved/path-card.md)', () => {
  assert.equal(livePathOf(F(), fp()), 'first-visit', 'no ascites, no clot, no carvedilol: the first visit');
  assert.equal(livePathOf(F({ grade: 2 }), fp({ asc: 3000 })), 'ascites');
  assert.equal(livePathOf(F({ grade: 0 }), fp({ asc: 100 })), 'first-visit', 'a trace of fluid under the ascites path\'s own floor is not ascites');
  assert.equal(livePathOf(F(), fp({ clot: 0.3 })), 'pvtocc');
  assert.equal(livePathOf(F(), fp({ clot: 0.004 })), 'first-visit', 'under the clot path\'s own floor');
  assert.equal(livePathOf(F({ grade: 2 }), fp({ asc: 3000, clot: 0.6 })), 'ascites', 'ascites comes before the clot');
  assert.equal(livePathOf(F({ carv: true }), fp()), 'stopcarv', 'on carvedilol, the pressure kept: may it be stopped');
  assert.equal(livePathOf(F({ carv: true }), fp({ sbp: 84, dbp: 50 })), 'holdcarv', 'on carvedilol with SBP <90: reduce or stop now');
  assert.equal(livePathOf(F({ carv: true }), fp({ sbp: 96, dbp: 48 })), 'holdcarv', 'on carvedilol with MAP <65 (the printed mean, 64)');
  assert.equal(livePathOf(F({ carv: true, grade: 3, diur: true }), fp({ asc: 6000, sbp: 84, dbp: 50 })), 'holdcarv', 'a low pressure on carvedilol comes first, ascites or not');
  assert.equal(livePathOf(F({ carv: true, grade: 3, diur: true }), fp({ asc: 6000 })), 'ascites', 'on carvedilol with a kept pressure and ascites: ascites');
  assert.equal(livePathOf(F({ carv: false }), fp({ sbp: 80, dbp: 45 })), 'first-visit', 'a low pressure off carvedilol is not the carvedilol path');
  // the first visit reads the fingerprint's stiffness and platelets, as the card did
  assert.deepEqual(livePatientOf('first-visit', F(), fp({ lsm: 22, plt: 99 })), { lsm: 22, plt: 99, bmi: false, ant: false });
});

test('the model has no HRS-AKI: the carvedilol path on the model never says there is (it took the slide default before)', () => {
  const p = patientOf('holdcarv', livePatientOf('holdcarv', F({ carv: true }), fp()), fp());
  assert.equal(p.hrs, false);
  assert.equal(outcomeOf('holdcarv', litOf('holdcarv', p)), 'okk');
  assert.ok(chipsOf('holdcarv', p).includes('No HRS-AKI'));
  assert.doesNotMatch(readingFor('holdcarv', 'okk', p).why, /there is HRS-AKI/);
  // a slide's patient keeps its own: the slide default still has HRS-AKI
  assert.equal(patientOf('holdcarv', { held: false, sbp: 84, hrs: true }, null).hrs, true);
  assert.equal(patientOf('holdcarv', undefined, null).hrs, true);
});

test('the path card never changes size as the patient moves it from path to path: every width, the phone\'s map and the whole chart', () => {
  const states: [LiveFacts, ReturnType<typeof fp>][] = [
    [F(), fp()], [F(), fp({ lsm: 6, plt: 260 })], [F(), fp({ lsm: 45, plt: 60 })], [F({ grade: 1 }), fp({ asc: 900 })], [F({ grade: 3, diur: true, rate: 100 }), fp({ asc: 9000, tipsFlow: 1.2 })],
    [F(), fp({ clot: 0.4 })], [F(), fp({ clot: 1 })], [F({ carv: true }), fp()], [F({ carv: true }), fp({ lsm: 30, ssm: 60 })], [F({ carv: true }), fp({ sbp: 84, dbp: 50 })],
  ];
  for (const W of [300, 340, 380, 420, 460, 520]) for (const phone of [false, true]) {
    const hs = new Map<string, number>();
    const c = ctxOf('dark', W, phone ? 'phone-portrait' : 'desktop');
    for (const [f, x] of states) for (const of of ['auto', ...LIVE_PATHS] as const) {
      const at = of === 'auto' ? livePathOf(f, x) : of;
      const h = pathFrame({ of: at, patient: patientOf(at, livePatientOf(at, f, x), x), opts: { phone, stand: LIVE_PATHS } }, c).h;
      hs.set(`${at}`, Math.max(hs.get(at) ?? 0, h));
      assert.equal(h, [...hs.values()][0], `${W} ${phone ? 'map' : 'chart'} ${at}: ${h} px, ${[...hs].join(' ')}`);
    }
    assert.equal(new Set(hs.values()).size, 1);
  }
});

test('a card kept pinned under an old id comes back as its card, once, with its back set to what it showed', () => {
  assert.deepEqual(keptPins({ pinned: ['ladder', 'profile', 'spleen', 'inflow', 'stopcarv', 'holdcarv', 'gone'] }), {
    pinned: ['profile', 'fibroscan', 'flows', 'path'], tune: { fibroscan: { organ: 'spleen' }, flows: { show: 'comes' } },
  });
  // a back already set stands
  assert.deepEqual(keptPins({ pinned: ['spleen'], tune: { fibroscan: { organ: 'liver' } } }).tune, { fibroscan: { organ: 'liver' } });
  assert.deepEqual(keptPins({ pinned: ['stiffness', 'fibroscan'] }).pinned, ['fibroscan']);
  assert.deepEqual(keptPins({}), { pinned: [], tune: {} });
  assert.deepEqual(keptPins({ pinned: [3, null, 'flows'] }).pinned, ['flows']);
});

test('the two new backs: their choices are kept, checked when read back, and written through the one tune path', async () => {
  // (kept-check reads the stent's views, a .tsx: loaded through vite as widget-hardening does)
  const root = new URL('..', import.meta.url).pathname;
  const server = await createServer({ root, configFile: false, appType: 'custom', logLevel: 'silent', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  let checkTunes: (raw: unknown) => unknown;
  try { ({ checkTunes } = await server.ssrLoadModule('/src/ui/widgets/kept-check.ts') as { checkTunes: (raw: unknown) => unknown }); } finally { await server.close(); }
  assert.deepEqual(DEFAULT_TUNE.flows, { show: 'goes' });
  assert.deepEqual(DEFAULT_TUNE.path, { of: 'auto' });
  assert.deepEqual(checkTunes({ flows: { show: 'comes' }, path: { of: 'pvtocc' } }), { flows: { show: 'comes' }, path: { of: 'pvtocc' } });
  assert.deepEqual(checkTunes({ flows: { show: 'x' }, path: { of: 'bleed' } }), { flows: { show: 'goes' }, path: { of: 'auto' } });
  const flip = read('src/ui/widgets/Flip.tsx');
  for (const [fn, k] of [['FlowsBack', 'flows'], ['PathBack', 'path']] as const) {
    const a = flip.indexOf(`function ${fn}`), body = flip.slice(a, flip.indexOf('\n}\n', a));
    assert.match(body, new RegExp(`useTuneOf\\('${k}'\\)`));
    assert.doesNotMatch(body, /useWidgets|<select/);
  }
  assert.match(flip, /\['auto', "This patient's"\], \['first-visit', 'First visit'\], \['ascites', 'Ascites'\], \['pvtocc', 'Portal vein clot'\], \['stopcarv', 'Stopping carvedilol'\], \['holdcarv', 'Holding carvedilol'\]/);
  assert.match(flip, /\['goes', 'Where it goes'\], \['comes', 'Where it comes from'\]/);
});

test('slides are untouched: a slide names its own view or path, and only the gallery card stands for all five', () => {
  assert.match(read('src/ui/talk/ToolCardBody.tsx'), /case 'flows': return <FlowsCard of=\{tool\.of === 'inflow' \? 'inflow' : 'portal'\}/);
  assert.match(read('src/ui/talk/ToolCardBody.tsx'), /case 'stiffness': return <StiffCard /);
  // (a slide's back is only where the slide offered the choice: neither the flows nor the path kind has one)
  assert.match(read('src/ui/talk/slide-tune.ts'), /export const SLIDE_BACK: Readonly<Record<string, CardId>> = \{ doppler: 'doppler', lumen: 'lumen', fibroscan: 'fibroscan', scope: 'endoscopy', wall: 'endoscopy' \};/);
  assert.doesNotMatch(read('src/ui/charts/path/PathCard.tsx').replace(/\/\*\*[^]*?\*\//g, ''), /stand = /, 'no default stand: a slide\'s path card is sized by its own path');
});

test('rec 81: "Beat by beat" beside "Trend since you started" in Course; the old name shows nowhere', () => {
  assert.equal(nameOf('overtime'), 'Beat by beat');
  assert.equal(nameOf('trend'), 'Trend since you started');
  assert.equal(REGISTRY.find((r) => r.id === 'overtime')!.group, 'Course');
  for (const f of ['src/ui/widgets/catalogue-list.ts', 'src/ui/widgets/instruments.tsx', 'tutorial/content.json']) assert.doesNotMatch(read(f), /Pressures over time/, f);
});
