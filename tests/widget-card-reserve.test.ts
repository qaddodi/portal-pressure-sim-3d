// A widget card never blinks (Opus first-principles rec 75, 1 Dec 2026): a card that needs more height than its lock fades out, takes the new height unseen and fades back in. One headless run
// (scripts/card-grow-sweep.mjs: every card, every preset, Mac and iPhone) named the cards that did it; each now stands at the tallest it can need, so a patient change moves nothing:
//   flows (pill rows; the other view stands at the same height), plane and flowplane (the reading's lines), the old stiffness, spleen and path cards (since folded into FibroScan and the one path card, which stands at its tallest by `stand`),
//   overtime (the trace pane's taller layout stands unseen under it), trend (the header that wraps on a narrow card).
// This reads every preset's real numbers through the frames of the pictures that grew, at widget widths, and fails where a reserve card's height differs between patients.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csphFingerprint } from '../scripts/gen-engine-fixture.mjs';
import { flowParts, flowsInputOf } from '../src/ui/charts/flows/parts.ts';
import { flowsFrame } from '../src/ui/charts/flows/frame.ts';
import { ctxOfFp } from '../src/ui/charts/stiff/context.ts';
import { planeFrame } from '../src/ui/charts/plane/frame.ts';
import { toolPlane } from '../src/ui/charts/plane/model.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { ctxOf } from './charts-helpers.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const WIDTHS: [number, 'desktop' | 'phone-portrait'][] = [[300, 'phone-portrait'], [356, 'phone-portrait'], [440, 'desktop']];
const PRESET_IDS = (UI.presets as readonly { id: string }[]).map((p) => p.id);
const fps = async () => { const o: Record<string, any> = {}; for (const id of PRESET_IDS) o[id] = await csphFingerprint(id); return o; };

test('flows (both views), and the planes stand at one height for every preset, at every widget width', async () => {
  const all = await fps();
  const healthy = flowsInputOf(all.healthy)!;
  for (const [w, dev] of WIDTHS) {
    const c = ctxOf('light', w, dev);
    const heights: Record<string, Set<number>> = { flows: new Set(), inflow: new Set(), plane: new Set(), flowplane: new Set() };
    for (const id of PRESET_IDS) {
      const f = all[id], parts = flowParts(flowsInputOf(f)!, 'portal');
      if (parts) heights.flows!.add(flowsFrame({ of: 'portal', parts, healthy: flowParts(healthy, 'portal'), tiers: null, reserve: true }, c).frame.h);
      const inp = flowParts(flowsInputOf(f)!, 'inflow');
      if (inp) heights.inflow!.add(flowsFrame({ of: 'inflow', parts: inp, healthy: flowParts(healthy, 'inflow'), tiers: null, reserve: true }, c).frame.h);
      const ctx = ctxOfFp(f);
      for (const [key, spec] of [['plane', 'csph'], ['flowplane', 'flow-ppg']] as const) {
        const pl = toolPlane({ plane: spec })!;
        heights[key]!.add(planeFrame({ plane: pl, ring: f, ctx, card: true, reserve: true }, c).frame.h);
      }
    }
    for (const [k, s] of Object.entries(heights)) assert.equal(s.size, 1, `${k} at ${w} px: one height for every patient, got ${[...s].join(', ')}`);
  }
});

test('the cards the sweep named stand at their tallest: each is wired to its reserve', () => {
  const cat = readFileSync(`${ROOT}src/ui/widgets/catalogue.tsx`, 'utf8'), pic = readFileSync(`${ROOT}src/ui/widgets/pictures.tsx`, 'utf8'), ins = readFileSync(`${ROOT}src/ui/widgets/instruments.tsx`, 'utf8');
  assert.match(cat, /<FlowsCard of=\{show === 'comes' \? 'inflow' : 'portal'\}[^>]*\breserve \/>/);
  assert.match(cat, /<PlaneCard plane="csph" ring=\{f\} reserve \/>/);
  assert.match(pic, /<PlaneCard plane="flow-ppg"[^>]*\breserve \/>/);
  assert.match(ins, /className="wg-twin"[\s\S]*<OverTimePane plot=\{BEAT_PLOT\} \/>/);
  assert.match(readFileSync(`${ROOT}src/ui/widgets/controls.css`, 'utf8'), /\.wg-card \[data-pane="scope"\] \.pt-head \{ min-height: calc\(/);
});
