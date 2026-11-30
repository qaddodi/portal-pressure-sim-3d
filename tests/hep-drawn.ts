import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { DISC_R } from '../src/scene/lobule/widths.ts';
import { Lobule3D, weldRequest } from '../src/scene/micro3d/lobule3d.ts';
import { planWelds } from '../src/scene/lobule/welds.ts';
import { GAP, PX, SD_N, ID_N, cellDataSteps, lobuleWalls, type CellData } from '../src/scene/lobule/hepatocytes.ts';
import { PLATE_BOX, PLATE_S } from '../src/scene/lobule/plate.ts';
const lane = (a: number[], b = a): [number[], number[]] => [a, b];
const model = () => ({ zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85, 0.8, 0.7], P1: 11, P2: 8, P3: 5, P4: 4,
  flow: 1, portal: 1, art: 1, rev: { pre: false, sin: false, post: false }, lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0, septU: 0, act: 0,
  lanes: { origin: { pre: lane([0.6, 0.15, 0.25, 0]), sin: lane([0.45, 0.1, 0.2, 0.25]), post: lane([0.45, 0.1, 0.2, 0.25]) }, pass: { pre: lane([1, 0, 0, 0]), sin: lane([0.75, 0, 0, 0.25], [0, 0.75, 0, 0.25]), post: lane([0, 0.75, 0, 0.25]) } } }) as any;
/** The lobule's blood vessels as the 3D scene draws them, rasterised top down into plate px (the plate's N x N, 1 where a blood tube or a disc mouth is). Built from Lobule3D with the runtime weld plan. */
export function drawnBlood(over: Record<string, unknown> = {}): { drawn: Uint8Array; swell: { whole: number; share: number }; cvR: number } {   // bits: 1 blood, 2 lymph, 4 bile

  const shared = createShared(), flat = new LobuleView(shared), net = flat.net;
  const req = weldRequest(net), plan = planWelds(req.courses, { avoid: req.avoid, splay: false });
  const l3 = new Lobule3D(flat, shared);
  flat.snapModel({ ...model(), ...over }); flat.setVisible(true);
  l3.buildForTest('dark'); l3.layWeldsForTest(plan);
  for (let t = 1000; t < 6000; t += 50) { flat.update(t); l3.update(true, 0, t, 1, true); }
  const parts = (l3 as any).partsForTest as any[];
  const names = ['ground','cells','nuclei','s0','s1','s2','an','inlets','twigs','lt','duct','bile','mouthPv','mouthHa','mouthBd','mouthLv','mouthCv','cvScar'];
  const R = 3, B = PLATE_BOX * PLATE_S, SC = PX / (2 * B), N = PX;
  const toPx = (x: number, y: number) => [(x / R * PLATE_S + B) * SC, (-y / R * PLATE_S + B) * SC];
  const drawn = new Uint8Array(N * N); // bit per family: 1 blood, 2 lymph, 4 bile
  const fam: Record<string, number> = { s0: 1, s1: 1, s2: 1, an: 1, inlets: 1, twigs: 1, mouthPv: 1, mouthHa: 1, mouthBd: 1, mouthLv: 1, mouthCv: 1, lt: 2, duct: 2, bile: 4 };
  parts.forEach((p, i) => {
    const nm = names[i]!, f = fam[nm]; if (!f) return;
    const pos = p.geometry.getAttribute('position').array as Float32Array, idx = p.geometry.getIndex()?.array;
    p.group.updateMatrixWorld(true); const M = p.group.matrixWorld.elements as number[];
    const ga = (k: string) => (p.geometry.getAttribute(k)?.array as Float32Array | undefined), sw = ga('swell'), hug = ga('hug'), nrm = ga('normal')!;
    const uS = p.mats.toon.uniforms.uSwell.value as { x: number; y: number }, uH = p.mats.toon.uniforms.uHug.value as { x: number; y: number };
    const nt = idx ? idx.length / 3 : pos.length / 9;
    for (let t = 0; t < nt; t++) {
      const v = [0, 1, 2].map((k) => (idx ? idx[t * 3 + k]! : t * 3 + k));
      const P = v.map((q) => {
        // (the vertex shader's own moves, cel3d MICRO_VS: a hugging part rides its vessel's wall, a swelling one moves out along its normal by its radius times (whole + share x its place's share))
        let X = pos[q*3]!, Y = pos[q*3+1]!, Z = pos[q*3+2]!;
        if (hug) { const k = hug[q*4+2]! * (uH.x + uH.y * hug[q*4+3]!); X += hug[q*4]! * k; Y += hug[q*4+1]! * k; }
        if (sw) { const k = uS.x * sw[q*2]! + uS.y * sw[q*2+1]!; X += nrm[q*3]! * k; Y += nrm[q*3+1]! * k; Z += nrm[q*3+2]! * k; }
         return toPx(M[0]!*X + M[4]!*Y + M[8]!*Z + M[12]!, M[1]!*X + M[5]!*Y + M[9]!*Z + M[13]!); });
      const x0 = Math.max(0, Math.floor(Math.min(...P.map((q) => q[0]!)))), x1 = Math.min(N - 1, Math.ceil(Math.max(...P.map((q) => q[0]!))));
      const y0 = Math.max(0, Math.floor(Math.min(...P.map((q) => q[1]!)))), y1 = Math.min(N - 1, Math.ceil(Math.max(...P.map((q) => q[1]!))));
      const [a, b, c] = P as number[][]; const area = (b![0]! - a![0]!) * (c![1]! - a![1]!) - (b![1]! - a![1]!) * (c![0]! - a![0]!); if (Math.abs(area) < 1e-9) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((b![0]! - px) * (c![1]! - py) - (b![1]! - py) * (c![0]! - px)) / area, w1 = ((c![0]! - px) * (a![1]! - py) - (c![1]! - py) * (a![0]! - px)) / area, w2 = 1 - w0 - w1;
        if (w0 >= 0 && w1 >= 0 && w2 >= 0) drawn[y * N + x] |= f;
      }
    }
  });
  return { drawn, swell: flat.sinSwell, cvR: flat.cvRadiusNow };
}
