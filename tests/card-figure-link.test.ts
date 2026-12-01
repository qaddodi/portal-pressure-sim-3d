// Rec 84 (1 Dec 2026, Mohammad approved): the card and the figure point at each other. A chart word that names a vessel carries a link key; pointing at it lights the vessel with the
// highlight a pick already uses, beside the pick and never replacing it (no card opens or closes, the camera never moves); the vessel pointed at or picked on the figure marks every word
// with its key. Checked across every chart family that names a vessel, every look and four widths, and on the real scene's highlight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARTS } from '../src/ui/charts/registry.ts';
import { LINK_VESSELS, LOBULE_LINK, flowsLink, keysOfVessel, markedKeys, stationLink, useLink, vesselsOfKey } from '../src/ui/charts/link.ts';
import { STATIONS } from '../src/ui/charts/profile/model.ts';
import { ROUTES, INFLOW } from '../src/ui/charts/flows/parts.ts';
import { NETWORK } from '../src/scene/vessels/network.ts';
import { reconcile, type ReconcileTarget } from '../src/scene/reconcile.ts';
import { EMPTY_INTENT } from '../src/scene/intent.ts';
import { CelScene } from '../src/scene/scene.ts';
import { ctxOf, eachLook } from './charts-helpers.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const HOSTS = new Set(NETWORK.map((v) => v.host));

test('every link key lights vessels the figure has, and every vessel a card names has a key (stations, flows parts, shunt routes, the lobule\'s ends)', () => {
  for (const [k, ids] of Object.entries(LINK_VESSELS)) {
    assert.ok(ids.length > 0, `${k} lights something`);
    for (const id of ids) assert.ok(HOSTS.has(id), `${k}: ${id} is a vessel of the figure`);
  }
  for (const st of STATIONS) assert.equal(stationLink(st) !== undefined, st !== 'RA', `station ${st}: linked unless it is the atrium (a chamber, not a vessel)`);
  for (const [id] of ROUTES) assert.ok(flowsLink(id), `route ${id} linked`);
  for (const [id] of INFLOW) assert.ok(flowsLink(id), `inflow ${id} linked`);
  assert.equal(flowsLink('liver'), undefined); assert.equal(flowsLink('other'), undefined);
  assert.equal(flowsLink('portal'), 'CONF', 'the portal vein is one key on every card');
  for (const k of Object.values(LOBULE_LINK)) assert.ok(LINK_VESSELS[k], k);
});

/** Which chart words carry which key, for each specimen of a chart kind. */
const linkedWords = (kind: string, look: Parameters<typeof ctxOf>[0], w: number, device: Parameters<typeof ctxOf>[2]) => {
  const entry = CHARTS.find((c) => c.kind === kind)!;
  return entry.specimens.map((s) => {
    const words = s.build(ctxOf(look, w, device)).shapes.filter((x): x is TextShape => x.k === 'text' && !!x.s && (x.alpha ?? 1) > 0.5);
    return { id: s.id, words, linked: words.filter((x) => x.link) };
  });
};
const DEVICES = [[330, 'phone-portrait'], [420, 'tablet-portrait'], [560, 'desktop'], [260, 'phone-landscape']] as const;

test('the profile and the ladder: every station name but the atrium\'s links its station, in every look and width', () => {
  eachLook((look) => {
    for (const [w, dev] of DEVICES) {
      for (const kind of ['profile', 'ladder']) {
        for (const sp of linkedWords(kind, look, w, dev)) {
          const keys = new Set(sp.linked.map((x) => x.link));
          if (kind === 'ladder' && sp.id !== 'names' && !sp.linked.length) continue;   // (a strip without names: the names are drawn once over the column)
          for (const st of STATIONS) if (st !== 'RA') assert.ok(keys.has(st), `${kind}/${sp.id} ${look} ${w}: ${st} linked (${[...keys].join()})`);
          for (const x of sp.linked) assert.ok(!x.linkQuiet, 'a station name stands on the card, not on a fill: it is marked');
        }
      }
    }
  });
});

test('the flows bar: each part named links its vessels; a name on a segment lights them but is never retinted', () => {
  eachLook((look) => {
    for (const [w, dev] of DEVICES) {
      for (const sp of linkedWords('flows', look, w, dev)) {
        assert.ok(sp.linked.length > 0, `flows/${sp.id} ${look} ${w}: some part is linked`);
        for (const x of sp.linked) assert.ok(LINK_VESSELS[x.link!], x.link!);
        const named = sp.words.filter((x) => /Portal vein|Gastro|Splenorenal|Paraumbilical|Rectal|Retroperitoneal|TIPS|DIPS|Surgical|Hepatic artery/.test(x.s));
        for (const x of named) assert.ok(x.link, `flows/${sp.id}: "${x.s}" is linked`);
      }
    }
  });
});

test('across the lobule: the portal tract and the central vein link their stations in both views', () => {
  eachLook((look) => {
    for (const [w, dev] of DEVICES) {
      for (const sp of linkedWords('lobule', look, w, dev)) {
        assert.deepEqual(sp.linked.map((x) => `${x.s}:${x.link}`).sort(), ['Central vein:CV_R', 'Portal tract:RPV'], `lobule/${sp.id} ${look} ${w}`);
      }
    }
  });
});

test('the marks: the word pointed at, and the keys of the vessel under the pointer on the figure or picked there', () => {
  assert.deepEqual([...markedKeys({ card: null, figure: null, picked: null })], []);
  assert.deepEqual([...markedKeys({ card: 'RHV', figure: null, picked: null })], ['RHV']);
  assert.deepEqual([...markedKeys({ card: null, figure: 'PV_TRUNK', picked: null })], ['CONF']);
  assert.deepEqual([...markedKeys({ card: null, figure: null, picked: 'C1b' })], ['r:var']);
  assert.deepEqual(keysOfVessel('POST_R_MHV'), ['CV_R'], 'any of the central veins marks the Post- station and the lobule\'s Central vein');
  assert.deepEqual(keysOfVessel('AO'), []);
  assert.deepEqual(vesselsOfKey('IVCS'), ['IVC_IS', 'IVCS_RA']);
  useLink.setState({ card: null, figure: null, picked: null });
});

test('the intent: a pointed list is reconciled to the scene alone, and never touches the pick', () => {
  const calls: string[] = [];
  const to = new Proxy({}, { get: (_t, k) => (...a: unknown[]) => calls.push(`${String(k)}(${JSON.stringify(a)})`) }) as ReconcileTarget;
  const a = reconcile(EMPTY_INTENT, { ...EMPTY_INTENT, picked: 'V_KID_L' }, to);
  calls.length = 0;
  const b = reconcile(a, { ...a, pointed: ['PV_TRUNK'] }, to);
  assert.deepEqual(calls, ['pointVessels([["PV_TRUNK"]])']);
  calls.length = 0;
  reconcile(b, { ...b, pointed: [] }, to);
  assert.deepEqual(calls, ['pointVessels([[]])']);
});

test('on the scene: a card\'s station lights its whole vein exactly as a pick does, beside the pick, which stays picked; letting go puts out only the pointed vein', () => {
  const s = new CelScene();
  try {
    const told: (string | null)[] = [];
    s.highlight.onPicked = (id) => told.push(id);
    const ink = (id: string) => s.vessels.find((o) => o.edge!.id === id)!.ink.uniforms;
    const run = () => { for (let i = 0; i < 40; i++) s.highlight.step(50); };
    s.highlight.set('V_KID_L'); run();
    const pickEnds = { ...(ink('V_KID_L').hiEnds!.value as { x: number; y: number }) };
    // the pick alone, and how a pick of the portal vein would look
    s.highlight.set('PV_TRUNK'); run();
    const asPick = ['PV_TRUNK', 'PV_TRUNK_1'].map((id) => { const u = ink(id); return [u.hiDir.value, u.hiOffset.value, (u.hiEnds!.value as { x: number }).x, (u.hiEnds!.value as { y: number }).y, u.hiFade!.value]; });
    s.highlight.set('V_KID_L'); run();
    told.length = 0;
    s.highlight.point(['PV_TRUNK']); run();
    assert.equal(s.highlight.picked, 'V_KID_L', 'the pick stays');
    assert.deepEqual(told, [], 'the pick store is never told: no card opens or closes');
    for (const id of ['PV_TRUNK', 'PV_TRUNK_1', 'V_KID_L']) assert.equal(ink(id).hiOn.value, 1, `${id} lit`);
    const asPoint = ['PV_TRUNK', 'PV_TRUNK_1'].map((id) => { const u = ink(id); return [u.hiDir.value, u.hiOffset.value, (u.hiEnds!.value as { x: number }).x, (u.hiEnds!.value as { y: number }).y, u.hiFade!.value]; });
    assert.deepEqual(asPoint, asPick, 'the pointed vein wears the pick\'s own highlight (ends, fade)');
    assert.deepEqual({ ...(ink('V_KID_L').hiEnds!.value as { x: number; y: number }) }, pickEnds, 'the pick\'s own line is unchanged');
    s.highlight.point([]); run();
    assert.equal(ink('PV_TRUNK').hiOn.value, 0); assert.equal(ink('V_KID_L').hiOn.value, 1);
    // a lit set (a shunt's targets) and a pointed vein together; the lit set wins its own vessels
    s.highlight.setOnly(['V_KID_L']); s.highlight.point(['V_KID_L', 'RHV_IVC']); run();
    assert.equal((ink('V_KID_L').hiEnds!.value as { x: number }).x, 1e3, 'a target stays whole');
    assert.equal(ink('RHV_IVC').hiOn.value, 1);
    s.highlight.point([]); s.highlight.setOnly([]); run();
    for (const o of s.vessels) assert.equal(o.ink.uniforms.hiOn.value, 0, `${o.edge!.id} out`);
  } finally { s.dispose(); }
});

test('a chart\'s text layer writes the key on a shown linked word, wears the mark while its vessel is pointed at or picked, and drops the key when the word is hidden', async () => {
  const { syncMarks } = await import('../src/ui/charts/link-wire.ts');
  const { TextLayer } = await import('../src/ui/charts/text-layer.ts');
  const all: Record<string, unknown>[] = [];
  const mk = (): Record<string, unknown> => {
    const attrs = new Map<string, string>(), cls = new Set<string>();
    const e: Record<string, unknown> = {
      ownerDocument: doc, style: { setProperty() {} }, textContent: '', append() {}, remove() {}, animate() {},
      setAttribute: (k: string, v: string) => attrs.set(k, v), getAttribute: (k: string) => attrs.get(k) ?? null, removeAttribute: (k: string) => attrs.delete(k),
      classList: { add: (...c: string[]) => c.forEach((x) => cls.add(x)), remove: (...c: string[]) => c.forEach((x) => cls.delete(x)), toggle: (c: string, on: boolean) => (on ? cls.add(c) : cls.delete(c)), contains: (c: string) => cls.has(c) },
      cls,
    };
    all.push(e);
    return e;
  };
  const doc = { createElement: mk, getElementsByClassName: (c: string) => all.filter((e) => (e.cls as Set<string>).has(c)) } as unknown as Document;
  const word = (s: string, link?: string, alpha = 1) => ({ k: 'text', s, x: 0, y: 0, size: 13, color: [0, 0, 0, 1], alpha, ...(link ? { link } : {}) }) as unknown as TextShape;
  useLink.setState({ card: null, figure: null, picked: 'PV_TRUNK' });
  const l = new TextLayer(doc);
  l.sync([word('PV', 'CONF'), word('HV', 'RHV'), word('8')]);
  const spans = all.filter((e) => (e.cls as Set<string>).has('lk'));
  assert.equal(spans.length, 2, 'the two names are linked, the number is not');
  const on = () => spans.map((e) => (e.cls as Set<string>).has('lk-on'));
  assert.deepEqual(on(), [true, false], 'a word comes in marked when its vessel is picked');
  useLink.setState({ picked: null, figure: 'RHV_IVC' }); syncMarks(doc);
  assert.deepEqual(on(), [false, true], 'the vessel under the pointer on the figure marks its word');
  useLink.setState({ figure: null }); syncMarks(doc);
  assert.deepEqual(on(), [false, false]);
  l.sync([word('PV', 'CONF', 0), word('HV', 'RHV'), word('8')]);
  assert.equal(all.filter((e) => (e.cls as Set<string>).has('lk')).length, 1, 'a word faded out links nothing');
  useLink.setState({ card: null, figure: null, picked: null });
});
