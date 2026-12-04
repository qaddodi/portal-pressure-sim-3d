// Blood runs downhill, and the flows bar names what it counts (capture review 94f3447 item 6, 4 Dec 2026: on Same gradient 6 "Sinusoids 18.1" stood above "Portal vein 17.6" while the
// bar sent "Liver 18%" of portal flow to the liver). The engine was right: the portal venules ran out of the liver (the sinusoids fed by the artery alone), and the bar's liver part,
// 100 − the engine's shunted share, was arterial blood crossing the sinusoids, named as portal blood. Held here on every slide of every talk, from the baked states (no engine run):
//  1. every vessel with forward flow runs from the higher pressure to the lower, in the slide's own pressures;
//  2. the shown sinusoids read above the shown portal vein only where portal blood leaves the liver (a portal venule's flow runs backward);
//  3. the bar's liver part is 100 − the shunted share the words' {shunt} print (one source), and neither it nor the card's heading calls it portal blood;
//  4. no slide line gives {shunt} as a share "of portal blood/flow" (his pick 4 Dec: "Say blood, keep numbers"; docs/approved/flows-bar.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ensureChartsBaked } from './baked-decks.ts';
import { engineKey } from '../src/ui/charts/baked/key.ts';
import { EDGES, NODES } from '../src/engine/hales/portal/topology.js';
import { flowParts, flowsInputOf, LIVER, FLOWS_TITLE, FLOWS_SHORT } from '../src/ui/charts/flows/parts.ts';
import { routeMarker } from '../src/ui/charts/flows/layout.ts';

type At = { P: Record<string, number>; Q: Record<string, number> };
type Fp = { pv: number; sin: number; shunt: number; at?: At };
const E = EDGES as { id: string; from: string; to: string }[], N = NODES as { id: string }[];
const NI = new Map(N.map((n, i) => [n.id, i])), EI = new Map(E.map((e, i) => [e.id, i]));
const TOL = 0.05;

ensureChartsBaked();
const dir = new URL('../public/baked/', import.meta.url), key = engineKey();
const decks = readdirSync(dir).filter((f) => f.startsWith(`charts-${key}-`)).map((f) => ({
  id: f.slice(`charts-${key}-`.length, -5), states: (JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { states: ({ fp: Fp } | null)[] }).states,
}));
const each = (fn: (where: string, fp: Fp, at: At) => void) => {
  for (const d of decks) d.states.forEach((s, i) => { if (s?.fp?.at) fn(`${d.id} slide ${i + 1}`, s.fp, s.fp.at); });
};

test('the baked states cover every talk', () => {
  assert.ok(decks.length >= 40, `${decks.length} talks baked`);
  let n = 0; each(() => { n++; });
  assert.ok(n >= 500, `${n} slides with flows`);
});

test('every vessel with forward flow runs from the higher pressure to the lower, on every slide', () => {
  const bad: string[] = [];
  each((where, _fp, at) => E.forEach((e, k) => {
    const q = at.Q[k] ?? 0, dp = (at.P[NI.get(e.from)!] ?? 0) - (at.P[NI.get(e.to)!] ?? 0);
    if (q > TOL && dp < -TOL) bad.push(`${where}: ${e.id} carries ${q.toFixed(2)} mL/s uphill (${dp.toFixed(2)} mmHg)`);
  }));
  assert.deepEqual(bad.slice(0, 20), []);
});

test('the sinusoids read above the portal vein only where portal blood leaves the liver', () => {
  const bad: string[] = [];
  let seen = 0;
  each((where, fp, at) => {
    if (!(fp.sin > fp.pv + TOL)) return;
    seen++;
    const out = ['PRE_R', 'PRE_L'].some((id) => (at.Q[EI.get(id)!] ?? 0) < 0);
    if (!out) bad.push(`${where}: sinusoids ${fp.sin.toFixed(1)} above portal vein ${fp.pv.toFixed(1)} with portal blood still entering the liver`);
  });
  assert.deepEqual(bad, []);
  assert.ok(seen > 0, 'Same gradient 6 is one such slide: the rule must have something to judge');
});

test('the bar\'s liver part is 100 − the shunted share the words print, and is never named portal blood', () => {
  const bad: string[] = [];
  each((where, fp) => {
    const parts = flowParts(flowsInputOf(fp as never), 'portal');
    const liver = parts?.find((p) => p.id === 'liver')?.pct ?? 0, want = 100 - Math.round(Math.min(1, Math.max(0, fp.shunt)) * 100);
    if (liver !== want) bad.push(`${where}: bar ${liver}%, 100 − shunted share ${want}%`);
  });
  assert.deepEqual(bad.slice(0, 20), []);
  for (const words of [LIVER[1], FLOWS_TITLE, FLOWS_SHORT, routeMarker([{ id: 'liver', name: LIVER[1], tone: '', pct: 100 }], 300, 12, (t) => t.length * 6)!.text]) {
    assert.doesNotMatch(words, /portal/i, `"${words}"`);
  }
  assert.equal(LIVER[1], 'Through the liver');
});

test('no slide line gives the shunted share as a share of portal blood', () => {
  const bad: string[] = [];
  const walk = (d: URL) => {
    for (const ent of readdirSync(d, { withFileTypes: true })) {
      const u = new URL(ent.name + (ent.isDirectory() ? '/' : ''), d);
      if (ent.isDirectory()) walk(u);
      else if (/\.(ts|js|json)$/.test(ent.name)) {
        const text = readFileSync(u, 'utf8');
        for (const m of text.matchAll(/\{shunt[^}]*\}[^."]{0,12}\bof (?:the |her |his )?portal (?:blood|flow)|[Ss]hunted (?:share of )?(?:the )?portal blood/g)) bad.push(`${ent.name}: "${m[0]}"`);
      }
    }
  };
  walk(new URL('../src/decks/', import.meta.url));
  walk(new URL('../src/ui/', import.meta.url));
  assert.deepEqual(bad, []);
});
