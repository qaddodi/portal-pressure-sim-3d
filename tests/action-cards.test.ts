// The tap-anything cards against its own: every card's words and verbs, what it reads and says for six patients, and what each slider and toggle does to the
// parameters (tests/fixtures/actions-baseline.json, written by scripts/gen-actions.mjs from the preview branch's actions.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { partOf } from '../src/engine/hales/portal/topology.js';
import { cardFor, normalizeSel, type Card, type Verb } from '../src/ui/action/cards.ts';
import type { Env } from '../src/ui/action/read.ts';
import { EI, NI, SPAN_HVPG, flowNum } from '../src/ui/action/read.ts';
import { fmt } from '../src/ui/charts/fmt.ts';
import { stentedBy, PSG } from '../src/engine/hv-flag.ts';
import type { Sel } from '../src/ui/action/selection.ts';
import { asName } from '../src/shared/vessel-name.ts';
import { frameByIds } from './frame-by-id.ts';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { computeMetrics } from '../src/engine/hales/portal/metrics.js';
import { EDGES as ALL_EDGES, isHepaticArteryProbe } from '../src/engine/hales/portal/topology.js';
const ARTERY_EDGES = (ALL_EDGES as { id: string }[]).filter((e) => isHepaticArteryProbe(e));

// (the recorded frames predate the engine's HVPG verdict (hales-engine PR 35): it is the engine's, for the patient's own parameters, laid on the recorded metrics; never the page's guess)
const VERDICT = ['hvpgValid', 'hvpgReason', 'hvpgCaveat', 'hvpgVein'] as const;
function verdictOf(params: unknown): Record<string, unknown> {
  // (the recorded parameters are the recorded ones: the engine's new parameters (pvWidth, plateletOutput, albuminSet, occludedBy) take their defaults, or the matrix is singular)
  const m = computeMetrics(new Engine({ params: { ...(new Engine() as { params: object }).params, ...(params as object) } } as never)) as Record<string, unknown>;
  return Object.fromEntries(VERDICT.map((k) => [k, m[k]]));
}

type J = any;
const RENAMED: Record<string, string> = { 'Take down shunt': 'Remove shunt', 'Open the lobule view': 'Open the lobule', 'Zoom into the sinusoid': 'Open the sinusoid', Endoscope: 'Endoscopy' };
// (3 Dec 2026, owner picks C1 and C2: one term, red wale marks, and site words without hyphens; the recorded words are the old spellings. Only these exact phrases move.)
const RESPELT: [string, string][] = [['Red wale signs', 'Red wale marks'], ['pre-sinusoidal', 'presinusoidal'], ['post-sinusoidal', 'postsinusoidal']];
const fx: J = JSON.parse(RESPELT.reduce((s, [a, b]) => s.split(a).join(b), readFileSync('tests/fixtures/actions-baseline.json', 'utf8')));
// (the icon fixes, docs/approved/icons.md, 3 Dec: card 17, surgical shunts and Add shunt draw `shunt`, a bridge joining two veins,
// where the stent is drawn; card 9, the sinusoid verb draws `sinusoid` and `explore` is retired; cards 10-11, endoscopy draws
// `endoscope` and `scope-ring` is retired; card 14, `ffwd` is `jump`; cards 6-7, `arrow-left` is `chev-left`)
const ICON_FIXES: Record<string, string> = { explore: 'sinusoid', 'scope-ring': 'endoscope', ffwd: 'jump', 'arrow-left': 'chev-left' };
for (const c of fx.cards) for (const v of c.verbs ?? []) {
  if (v.id === 'shunt' && v.icon === 'stent') v.icon = 'shunt';
  else if (v.icon && ICON_FIXES[v.icon]) v.icon = ICON_FIXES[v.icon];
}
// (the 3D app took the Inject dye button out on 24 Nov 2026, docs/approved/dye.md: the recorded catalogue's dye verb is not expected)
for (const c of fx.cards) if (c.verbs) c.verbs = c.verbs.filter((v: J) => v.type !== 'dye');
// (2 Dec 2026, the X only closes, the UI audit's W5: a remove verb draws its own remove glyph, never the close X; docs/approved/buttons.md)
for (const c of fx.cards) for (const v of c.verbs ?? []) if (v.id === 'remove' && v.icon === 'close') v.icon = 'remove';
// (3 Dec 2026, one name per action, learner-language review item 3: the 3D app names these four once, in src/ui/shell/action-names.ts; the recorded words for them are the old names)
for (const c of fx.cards) for (const v of c.verbs ?? []) if (typeof v.label === 'string' && RENAMED[v.label]) v.label = RENAMED[v.label];
// (31 Dec 2026, docs/approved/liver-graft.md: splenic artery ligation is a third treatment of the spleen on its card)
for (const c of fx.cards) if (c.sel?.id === 'spleen') for (const v of c.verbs ?? []) if (v.type === 'seg') v.options.splice(2, 0, [3, 'Ligate artery']);
// (11 Dec 2026, Mohammad: "the shunts other than TIPS and DIPS should not have the options for stenosis diameter waist etc; just allow me to remove them": the added shunt card had the stent
// editor; the 3D card has Remove alone, tests/shunt-options.test.ts)
for (const c of fx.cards) if (c.sel?.type === 'edge' && /^X_/.test(c.sel.id) && c.verbs) c.verbs = c.verbs.filter((v: J) => v.type !== 'panel');
for (const rec of Object.values<J>(fx.readings)) for (const [k, r] of Object.entries<J>(rec)) if (/^edge:X_/.test(k) && r?.verbs) r.verbs = r.verbs.filter((v: J) => v.type !== 'panel');
// Plan 17 (22 Nov): a piece of a split vein is the vein (its tap selects the host), so the separate card for a piece is the one place 3D departs on purpose: tests/piece-sel.test.ts holds that.
const isPiece = (s: J) => s?.type === 'edge' && partOf(s.id) !== s.id;
fx.cards = fx.cards.filter((c: J) => !isPiece(c.sel));
for (const sets of Object.values<J>(fx.sets)) for (const k of Object.keys(sets)) if (k.startsWith('edge:') && partOf(k.slice(5)) !== k.slice(5)) delete sets[k];
// 27 Nov (the engine's junction table): a vessel's card is about its WHOLE vein's ends. It read the ends of the piece with the vein's id, so the mesenteric veins (V_INT, whose first piece ends at the
// junction SMV_R, on no list of portal nodes) said "Vein · systemic" on a portal vein, which the card now gets right. It is the one card that moves.
for (const c of fx.cards) if (c.sel?.type === 'edge' && c.sel.id === 'V_INT' && c.kicker === 'Vein · systemic') c.kicker = 'Vein · portal system';
// (so it reads its flow direction as every portal vein does, and its pressures at the ends of the whole vein; the recorded readings are the old ones, which had it as one portal vein with no status)
for (const rec of Object.values<J>(fx.readings)) if (rec['edge:V_INT'] && !rec['edge:V_INT'].status) rec['edge:V_INT'].status = rec['edge:SMV_CONF'].status;
// 27 Nov (engine junction table). A card is about the WHOLE vein its number the one its label shows (the station, read.ts STATION_OF): It showed the label's number on an unsplit vein, and the
// mean of the vein's two ends on the four it had (the portal vein's right branch, the inferior vena cava below the heart, the right hepatic vein and its posterior arm), so those four now say what their own label says.
// C3, C6, REX, S_PC and S_MC (the Circuit's re-landed ends) now end at the junction node the table names, not where they were drawn. Each is listed with its reason; every other reading is unchanged.
const DEPARTED: Record<string, Record<string, string>> = {
  // (2 Dec glue audit: the esophageal varices of an isolated fundal varix read "Obliterated" though nothing was done to them; only a treated varix reads so now, procedure-names.js treatedVarix)
  'organ:varices': { '*': 'untreated esophageal varices read the bed\'s pressure, not Obliterated' },
  'edge:IVC_IS': { pressure: 'reads its label' }, 'edge:PVH_R': { pressure: 'reads its label' },
  'edge:RHV_IVC': { pressure: 'reads its label', drop: 'a vein whose card reads one place has no drop' }, 'edge:POST_R_RHV': { pressure: 'reads its label', drop: 'a vein whose card reads one place has no drop' },
  // (each of these five ends at a junction node the table names, so every reading of it, its span included, comes from there)
  'edge:C6': { '*': 'ends at its junction node' }, 'edge:C3': { '*': 'ends at its junction node' }, 'edge:REX': { '*': 'ends at its junction node' },
  'edge:S_PC': { '*': 'ends at its junction node' }, 'edge:S_MC': { '*': 'ends at its junction node' },
  // (the engine's junction numbers at 4f4e49f move the pressure at C2's start by 0.1 mmHg: the recorded frame is the baseline's)
  'edge:C2': { '*': 'its start node reads 0.1 mmHg off the recorded frame' },
  // (C9 now leaves the cava at the table's own node, IVC_C, 0.079 down it: its pressure is read there)
  'edge:C9': { '*': 'starts at its junction node' },
};
// (594e69a57, 9 Dec: every artery and lobar vessel reads its own Doppler constant, ARTERY_DOPPLER_K, so its peak velocity is no longer 62: the common hepatic artery reads 35 cm/s)
for (const e of ARTERY_EDGES) DEPARTED[`edge:${e.id}`] = { ...DEPARTED[`edge:${e.id}`], velocity: 'an artery has its own Doppler constant' };
// 4 Dec 2026 (Mohammad: "sinusoids are sinusoids for pressure"; tests/sinusoids-one-name.test.ts): the two lobes' sinusoids are one card, "Sinusoids". The left-bed card is the right one's now (either
// bed opens it, as a piece opens its vein), and its flow and resistance are both beds as one: the flows added, the resistances in parallel, worked out below from the recorded frame.
for (const c of fx.cards) if (c.sel?.type === 'edge' && (c.sel.id === 'SIN_RR' || c.sel.id === 'SIN_LL')) c.title = 'Sinusoids';
// (21 Dec 2026, Mohammad: on the vein card each word of the vessel's name takes a capital, "Portal Vein")
for (const c of fx.cards) if (c.sel?.type === 'edge') c.title = asName(c.title);
fx.cards = fx.cards.filter((c: J) => !(c.sel?.type === 'edge' && c.sel.id === 'SIN_LL'));
for (const sets of Object.values<J>(fx.sets)) delete sets['edge:SIN_LL'];
const keyOf = (s: Sel) => `${s.type}:${(s as J).id ?? (s as J).part ?? (s as J).zone}`;
const STATIC = ['type', 'id', 'key', 'label', 'short', 'icon', 'min', 'max', 'step', 'def', 'info', 'hist', 'options', 'ticks', 'tickNames', 'danger', 'quiet', 'small', 'unit'];
const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o));
function diff(a: J, b: J, path = '', out: J = {}): J {
  const isO = (x: J) => x && typeof x === 'object' && !Array.isArray(x);
  if (isO(a) && isO(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], path ? `${path}.${k}` : k, out); }
  else if (JSON.stringify(a) !== JSON.stringify(b)) out[path] = b === undefined ? null : b;
  return out;
}
// (the baseline keeps ONE hysteresis for every vessel's pressure change: a change between 0.8 and 1 mmHg shows or not by what the last card read. 3D keeps one per card.)
const sameReading = (got: J, want: J, what: string) => {
  const g = got && { v: got.v, u: got.u, d: got.d ?? null, up: !!got.up };
  const edge = (x: string | null) => x != null && Math.abs(parseFloat(x.replace('−', '-'))) < 1;
  if (g && want && (g.d === null) !== (want.d === null) && edge(g.d ?? want.d)) return assert.deepEqual({ ...g, d: 0 }, { ...want, d: 0 }, what);
  assert.deepEqual(g, want, what);
};
const near = (a: unknown, b: unknown, what: string) => {
  if (typeof a === 'number' && typeof b === 'number') assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${what}: ${a} vs ${b}`);
  else assert.deepEqual(a, b, what);
};

function patient(id: string): Env & { P: J } {
  // (the recorded frame is arrays in the engine's order before the junction table: laid out again by id, and what it cannot have comes from the engine's own frame, scripts/gen-actions-fresh.mjs)
  const r = fx.patients[id], fr = frameByIds(r.frame, r.fresh);
  const metrics = { ...fr.metrics, ...verdictOf(r.params) };
  const f = { ...fr, metrics, P: Float32Array.from(fr.P), Pf: Float32Array.from(fr.Pf), Q: Float32Array.from(fr.Q), Qf: Float32Array.from(fr.Qf), D: Float32Array.from(fr.D) };
  return { f, p: r.params, ref: frameByIds(r.healthy, { P: r.fresh.hP, Pf: r.fresh.hP, Q: r.fresh.hQ, Qf: r.fresh.hQ, D: r.fresh.D }), P: r.params };
}

test('the catalogue has the same cards as the recorded baseline, with the same words and verbs', () => {
  for (const c of fx.cards) {
    const card = cardFor(c.sel);
    if (c.none) { assert.equal(card, null, keyOf(c.sel)); continue; }
    assert.ok(card, keyOf(c.sel));
    const c3 = card as Card, w = keyOf(c.sel);
    assert.equal(c3.kicker, c.kicker, `${w} kicker`); assert.equal(c3.title, c.title, `${w} title`); assert.equal(c3.why, c.why, `${w} why`);
    assert.equal(c3.edge ?? null, c.edge, `${w} edge`); assert.equal(!!c3.noValue, c.noValue, `${w} noValue`); assert.equal(!!c3.noDetails, c.noDetails, `${w} noDetails`);
    assert.equal(!!c3.span, c.hasSpan, `${w} span`);
    if (c.spanLabels) assert.deepEqual({ el: c3.span!.el, dn: c3.span!.dn, cut: c3.span!.cut }, c.spanLabels, `${w} span words`);
    // (the lumen figure under a vessel card's Thrombus slider, 8 Dec 2026 (236d35038), is this app's own verb: the baseline has no such verb, so it is left out of the comparison)
    // (as are the living-donor graft's: the liver card's way to the graft, and the direct shunt's take-down under its name on a graft, docs/approved/liver-graft.md)
    const verbs = c3.verbs.filter((v) => v.type !== 'figure' && !['Liver graft', 'Remove the shunt'].includes((v as J).label));
    assert.deepEqual(verbs.map((v) => v.type), c.verbs.map((v: J) => v.type), `${w} verb types`);
    c.verbs.forEach((fv: J, i: number) => {
      const v = verbs[i] as J;
      for (const k of STATIC) if (fv[k] !== undefined) assert.deepEqual(v[k], fv[k], `${w} verb ${i} (${fv.type} ${fv.id ?? ''}) ${k}`);
      if (fv.formatAt) assert.deepEqual([v.min, v.max, v.def].map((x: number) => v.format(x)), fv.formatAt, `${w} verb ${i} format`);
    });
  }
});

test('a station or a micro-vessel stands for the structure the baseline opens', () => {
  assert.deepEqual(normalizeSel({ type: 'node', id: 'CONF' }), { type: 'edge', id: 'PV_TRUNK' });
  assert.deepEqual(normalizeSel({ type: 'node', id: 'W_R' }), { type: 'edge', id: 'RHV_IVC' });
  assert.deepEqual(normalizeSel({ type: 'node', id: 'VAR' }), { type: 'organ', id: 'varices' });
  assert.deepEqual(normalizeSel({ type: 'edge', id: 'POST_R_RHV' }), { type: 'edge', id: 'RHV_IVC' });
  assert.deepEqual(normalizeSel({ type: 'edge', id: 'SIN_LL' }), { type: 'edge', id: 'SIN_RR' }, 'the left bed opens the one Sinusoids card (4 Dec)');
  assert.equal(normalizeSel({ type: 'edge', id: 'NOT_A_VESSEL' }), null);
  assert.equal(normalizeSel({ type: 'organ', id: 'liver' })?.type, 'organ');
});

for (const id of fx.presets as string[]) {
  test(`${id}: every card reads, says and shows what the baseline does`, () => {
    const shown = patient(id);
    // (the lobule cards read the beat-by-beat pressures when the golden was taken; this app reads the SHOWN ones, like every other reading, so the portal venule a card prints is the number
    // the lobule's label prints (tests/reads-one-source.test.ts). The one departure: the golden's lobule cards are read against the instant's pressures, which is all the recorded value was.)
    const instant = { ...shown, f: { ...shown.f, Pf: shown.f.P } };
    const rec = fx.readings[id];
    // (the sinusoids' two bed readings, both lobes as one: see the 4 Dec note above)
    const sinBed = (env: Env): [string, string] => {
      const qf = env.f.Qf ?? env.f.Q, pf = env.f.Pf ?? env.f.P, bed = (e: string, a: string, b: string) => { const q = Math.abs(qf[EI[e]!]!) * 0.06; return { q, r: q > 0.005 ? (pf[NI[a]!]! - pf[NI[b]!]!) / q : null }; };
      const R = bed('SIN_RR', 'SIN_R', 'CV_R'), L = bed('SIN_LL', 'SIN_L', 'CV_L'), rs = [R.r, L.r].filter((r): r is number => r != null && r > 0);
      return [flowNum(R.q + L.q), rs.length ? fmt(1 / rs.reduce((t, r) => t + 1 / r, 0), 1) : '—'];
    };
    if (rec['edge:SIN_RR']) { const [q, r] = sinBed(shown); rec['edge:SIN_RR'].verbs[0].value = q; rec['edge:SIN_RR'].verbs[1].value = r; }
    for (const c of fx.cards) {
      if (c.none) continue;
      const env = keyOf(c.sel).startsWith('lobule:') ? instant : shown;
      const card = cardFor(c.sel)!, w = `${id} ${keyOf(c.sel)}`, r = rec[keyOf(c.sel)];
      if (!r) continue;
      if (r.value) for (const [lens, want] of Object.entries(r.value)) {
        const got = card.value({ ...env, lens }), dep = DEPARTED[keyOf(c.sel)]?.[lens] ?? DEPARTED[keyOf(c.sel)]?.['*'];
        if (dep) { assert.ok(got && /\d/.test(got.v), `${w} value (${lens}) reads a number (${dep})`); continue; }
        sameReading(got, want, `${w} value (${lens})`);
      }
      else assert.equal(card.noValue, true, `${w} has no value`);
      assert.deepEqual(card.status ? card.status(env) : null, r.status ? r.status : null, `${w} status`);
      // (the recorded span never swaps its ends for a vessel that runs backward: the `else` of that line sits inside its comment, so it keeps the last card's. 3D does what the comment says.)
      // lint-ok long-line: as it stood, one word changed
      if (r.span && !DEPARTED[keyOf(c.sel)]?.['*'] && ((env.f.Qf ?? env.f.Q)[(card as Card).edge ? EI[card.edge!]! : 0]! >= -0.01 || !card.edge)) { const s = card.span!.at(env); near(s.a, r.span.a, `${w} span a`); near(s.b, r.span.b, `${w} span b`); near(s.d, r.span.d, `${w} span d`); // (the one departure of the F-17 ruling, 2 Dec 2026: the old card showed the liver's HVPG span beside a TIPS, this app hides it and says where to look)
        const stent = !!env.p && stentedBy(env.p) && card.span === SPAN_HVPG;
        if (stent) { assert.equal(s.ok, false, `${w} span ok (a stent is in: no HVPG)`); assert.equal(s.gone, PSG.instead); } else assert.equal(s.ok, r.span.ok, `${w} span ok`); }
      r.verbs.filter((fv: J) => fv.type !== 'dye').forEach((fv: J, i: number) => {
        const v = card.verbs[i] as Verb & J, x = `${w} verb ${i} (${fv.type} ${fv.id ?? ''})`;
        // (the hepatic artery's velocity reading is its own: see DEPARTED)
        if (v.type === 'read' && DEPARTED[keyOf(c.sel)]?.velocity) assert.match(String(v.value(env)), /\d/, `${x} reads a number (${DEPARTED[keyOf(c.sel)]!.velocity})`);
        else if (v.type === 'read' || v.type === 'stat') assert.equal(v.value(env), fv.value, x);
        else if (v.type === 'about') assert.deepEqual([...v.text(env)], fv.lines, x);
        else if (v.type === 'meter') near(v.share(env), fv.share, x);
        else if (v.type === 'slider') { near(v.get(env.p), fv.get, `${x} get`); assert.equal(v.format(v.get(env.p)), fv.text, `${x} text`); }
        else if (v.type === 'toggle') assert.equal(v.get(env.p), fv.get, x);
        else if (v.type === 'seg') assert.equal(v.get(env.p), fv.get, x);
        if (v.showIf && fv.showIf !== undefined) assert.equal(v.showIf(env), fv.showIf, `${x} showIf`);
        if (v.type === 'button' && fv.note !== undefined && v.note) assert.equal(v.note(env), fv.note, `${x} note`);
      });
    }
  });
}

for (const id of Object.keys(fx.sets)) {
  test(`${id}: every slider and toggle changes the parameters as the baseline does`, () => {
    const { P } = patient(id);
    for (const [key, list] of Object.entries<J>(fx.sets[id])) {
      const card = cardFor(JSON.parse(`{"type":"${key.split(':')[0]}","${key.startsWith('edge') ? 'id' : key.startsWith('organ') ? 'id' : /\d$/.test(key) && key.startsWith('lobule:') && !isNaN(+key.slice(7)) ? 'zone' : 'part'}":${/^(edge|organ):/.test(key) ? JSON.stringify(key.slice(key.indexOf(':') + 1)) : isNaN(+key.slice(7)) ? JSON.stringify(key.slice(7)) : key.slice(7)}}`))!;
      for (const s of list) {
        const v = card.verbs.find((x) => (x as J).id === s.id && (x.type === 'slider' || x.type === 'toggle')) as J;
        assert.ok(v, `${key} ${s.id}`);
        if (v.type === 'slider') {
          for (const [x, want] of Object.entries(s.probes)) {
            if (x === 'midThenDef') continue;
            const p = clone(P); v.set(p, +x); assert.deepEqual(diff(P, p), want, `${key} ${s.id} at ${x}`);
          }
          const mid = +(v.min + (v.max - v.min) * 0.37).toFixed(3), p1 = clone(P); v.set(p1, mid); const p2 = clone(p1); v.set(p2, v.def);
          assert.deepEqual(diff(p1, p2), s.probes.midThenDef, `${key} ${s.id} back to its default`);
        } else {
          const on = clone(P), off = clone(P); v.set(on, true); v.set(off, false); const on2 = clone(on); v.set(on2, false);
          assert.deepEqual(diff(P, on), s.on, `${key} ${s.id} on`); assert.deepEqual(diff(P, off), s.off, `${key} ${s.id} off`); assert.deepEqual(diff(on, on2), s.onThenOff, `${key} ${s.id} on then off`);
        }
      }
    }
  });
}

test('every verb names an icon the app draws', async () => {
  const { hasIcon } = await import('../src/ui/shell/icon-paths.ts');   // (the app's one icon family)
  const missing = new Set<string>();
  for (const c of fx.cards) { const card = cardFor(c.sel); for (const v of card?.verbs ?? []) if ((v as J).icon && !hasIcon((v as J).icon)) missing.add((v as J).icon); }
  assert.deepEqual([...missing], []);
});

test('a card prints one small snapshot, equal while nothing it prints changes; a shunt starts only from a vein that can take one', async () => {
  const { snapOf, sameSnap } = await import('../src/ui/action/snap.ts');
  const env = patient('cirr-decomp');
  const pv = cardFor({ type: 'edge', id: 'PV_TRUNK' })!, a = snapOf(pv, env), b = snapOf(pv, { ...env });
  assert.ok(sameSnap(a, b));
  const shunt = pv.verbs.findIndex((v) => v.type === 'button' && v.id === 'shunt');
  assert.equal(a.verbs[shunt]!.show, true);
  const art = cardFor({ type: 'edge', id: 'A_SMA' })!;
  assert.equal(art.verbs.some((v) => v.type === 'button' && v.id === 'shunt'), false);
  const moved = snapOf(pv, { ...env, p: { ...env.p, stenosis: { PV_TRUNK: 0.4 } } });
  assert.ok(!sameSnap(a, moved));
});
