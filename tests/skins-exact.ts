// The body's junction skins as a live build makes them (planned and meshed here, about 20 s), kept on disk exactly (no rounding, unlike the shipped skins.bin) and laid into a test's own SkinSet as its `baked` dep.
// Keyed on the skin bake's own signature (scripts/bake-sig.mjs); a SkinSet whose figure differs from it plans live as before (the digest).
import { fileURLToPath } from 'node:url';
import { Group } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { setSmoothJoins, smoothJoinsOn } from '../src/scene/vessels/join-mode.ts';
import { SkinSet } from '../src/scene/vessels/skin/skin-set.ts';
import type { BakedSkins } from '../src/scene/vessels/skin/baked.ts';
import { SKINS_EXTRAS, SKINS_SKIP, bakeSig } from '../scripts/bake-sig.mjs';
import { memo } from './disk-memo.ts';

function liveBake(): BakedSkins {
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const scene = new CelScene(), parent = new Group();
  try {
    const set = new SkinSet({ vessel: (id) => scene.vesselObject(id), stateOf: () => undefined, make: (mesh, axes) => ({ node: mesh.junction.node, mesh, axes, object: new Group(), setArm() {}, setArc() {}, setPres() {}, setArmCopy() {}, setTransparent() {}, dispose() {} }) as never, add: (o) => parent.add(o as never), remove: (o) => parent.remove(o as never), warn: () => {} });
    set.build(2);
    return set.bake();
  } finally { (scene as unknown as { dispose?(): void }).dispose?.(); setSmoothJoins(was); }
}
let held: BakedSkins | undefined;
/** The live-built skins at rest, for a `baked` dep. */
export const exactSkins = (): BakedSkins => (held ??= memo('skins-exact', [], liveBake, bakeSig(fileURLToPath(new URL('../scripts/bake-skins.mjs', import.meta.url)), SKINS_EXTRAS, SKINS_SKIP)));
