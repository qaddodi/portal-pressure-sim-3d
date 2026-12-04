// iPhone ?perf at 2bf4d9eb: the micro priming's "lobule first frame" step was 24 ms, 13 of them the vessels' lens colours. They are laid in steps of their own before it
// (lobule3d.ts primeInk: the look, then a part or 8192 vertices a step), the same colours to the bit, and the first frame finds them laid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { CelScene } = await import('../src/scene/scene.ts');
import type { LobuleModel } from '../src/scene/lobule/model.ts';

const model = (o: Partial<LobuleModel> = {}): LobuleModel => ({
  zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85, 0.85, 0.75], P1: 11, P2: 8, P3: 5, P4: 4, flow: 1, portal: 1, art: 1, rev: { pre: false, sin: false, post: false },
  lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0, septU: 0, act: 0, ...o,
});
type Part = { part: { geometry: { getAttribute(n: string): { array: Float32Array } } } };
type Lob = { flat: { snapModel(m: LobuleModel): void; lens: string }; coloured: Part[]; inkKey: string; stepInk(now: number): boolean; writeInk(c: unknown): void };
type Sc = { micro: { lobule: Lob } | null; microStep(): boolean; lobuleFramed: boolean; lobuleInked: boolean; microWhat: string; buildMicroIdle(): void };

for (const lens of ['pressure', 'origin']) {
  test(`${lens}: the priming lays the lens colours in their own steps, the first frame writes none, and they are the colours a whole write makes`, () => {
    const s = new CelScene() as unknown as Sc;
    s.buildMicroIdle = () => undefined;
    let g = 0;
    while (g++ < 200000 && !s.micro) s.microStep();
    const lob = s.micro!.lobule;
    lob.flat.snapModel(model()); lob.flat.lens = lens;
    let inkSteps = 0;
    while (g++ < 200000 && !s.lobuleInked) { s.microStep(); if (s.microWhat === 'lobule ink') inkSteps++; }
    assert.ok(inkSteps > 3, `the colours took ${inkSteps} steps`);
    const orig = lob.writeInk.bind(lob);
    let writes = 0;
    lob.writeInk = (c) => { writes++; orig(c); };
    while (g++ < 200000 && !s.lobuleFramed) s.microStep();
    assert.equal(writes, 0, 'the first frame found the colours laid');
    const laid = lob.coloured.map((e) => Float32Array.from(e.part.geometry.getAttribute('color').array));
    lob.inkKey = ''; lob.stepInk(0);
    assert.equal(writes, 1);
    lob.coloured.forEach((e, i) => assert.deepEqual(e.part.geometry.getAttribute('color').array, laid[i], `part ${i}: the same colours`));
  });
}
