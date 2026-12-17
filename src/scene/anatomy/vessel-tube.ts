// A vessel's tube as a three geometry (the page's; the workers read anatomy/vessels.ts, which carries no three).
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { vesselPoints, type VesselDef } from './vessels.ts';

export interface VesselGeometry {
  geometry: BufferGeometry;
  curve: CatmullRomCurve3;
  /** Arc length of the centreline in scene units. */
  length: number;
  /** Slices along the tube and sides round it: vertex (i, j) of the tube is i * (radial + 1) + j; the two end caps follow (the Circuit's morph reads this layout). */
  tubular: number;
  radial: number;
}

/** A tube along the centreline with round caps merged in, so a vessel is one geometry and two draw calls (toon and ink). uv.x = distance along
 *  the flow (0 to 1), uv.y = angle round; `tang` is the unit tangent for the flow chevrons. */
export function buildTube(pts: readonly { x: number; y: number; z: number }[], radius: number, caps = true, minSlices = 0): VesselGeometry {
  const curve = new CatmullRomCurve3(pts.map((p) => new Vector3(p.x, p.y, p.z)));
  const tubular = Math.max(16, Math.round(curve.getLength() * 30), minSlices);
  const radial = 14;
  const tube = new TubeGeometry(curve, tubular, radius, radial, false);
  const tang: number[] = [];
  for (let i = 0; i <= tubular; i++) {
    const t = curve.getTangentAt(i / tubular);
    for (let j = 0; j <= radial; j++) tang.push(t.x, t.y, t.z);
  }
  tube.setAttribute('tang', new Float32BufferAttribute(tang, 3));
  const parts: BufferGeometry[] = [tube];
  if (caps) {
    for (const end of [0, 1]) {
      const s = new SphereGeometry(radius, 14, 10);
      const pos = curve.getPointAt(end);
      s.translate(pos.x, pos.y, pos.z);
      const t = curve.getTangentAt(end);
      const n = s.attributes.position.count;
      const uv: number[] = [];
      const tg: number[] = [];
      for (let i = 0; i < n; i++) { uv.push(end, 0.5); tg.push(t.x, t.y, t.z); }
      s.setAttribute('uv', new Float32BufferAttribute(uv, 2));
      s.setAttribute('tang', new Float32BufferAttribute(tg, 3));
      parts.push(s);
    }
  }
  const geometry = parts.length > 1 ? mergeGeometries(parts, false)! : tube;
  return { geometry, curve, length: curve.getLength(), tubular, radial };
}

export function buildVessel(def: VesselDef, minSlices = 0): VesselGeometry {
  return buildTube(vesselPoints(def), def.radius, true, minSlices);
}
