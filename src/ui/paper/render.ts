// The figure drawn for paper: a second scene of its own (as the split orbit's twin, scene/twin/) on a white ground, the whole figure, drawn once with the stage's renderer
// lent for that task (figure-shot.ts borrow). Also where each named thing stands on it. The page's own figure and patient are not touched.
import { Box3, Vector3 } from 'three';
import { clock } from '../../clock/frame.ts';
import { turns } from '../../clock/slice.ts';
import { copyOfCanvas, figureShot } from '../../scene/figure-shot.ts';
import { Twin, type HealthyProfile } from '../../scene/twin/twin.ts';
import { wholeShot, ascitesBox } from '../../scene/camera/whole.ts';
import { STATIONS, ROUTE_STATIONS, curveOf } from '../../scene/labels/stations.ts';
import { CAPUT_FAN_ID } from '../../scene/vessels/feeder-fan.ts';
import { patient } from '../../engine/store.ts';
import type { EngineFrame } from '../../engine/hales/host/protocol.d.ts';
import type { CelScene } from '../../scene/scene.ts';
import { MARKS, type Mark } from './marks.ts';

/** The page the figure is framed on, CSS px (a little taller than wide, as the whole figure is), and the most pixels it is drawn with. */
const CSS = { w: 880, h: 1100 };
const MAX_PIXELS = { desktop: 12e6, touch: 9e6 } as const;
/** Steps of 100 ms of page time: every ease, the lens's crossfade and the collaterals' coils land. */
const SETTLE_STEPS = 80;

export interface Drawn {
  /** the whole render, white where there is no figure */
  canvas: HTMLCanvasElement;
  /** where each thing that is on the figure stands, canvas px */
  at: Map<string, { x: number; y: number }>;
}
export interface Who { frame: EngineFrame; params: unknown }

/** Where `m` stands on the drawn scene, scene units; null when it is not on this patient's figure. */
export function placeOf(s: CelScene, m: Mark, f: EngineFrame): Vector3 | null {
  const out = new Vector3();
  const drawn = (id: string): boolean => s.presence.stateOf(id) === 'shown' && !!s.vesselObject(id)?.group.visible;
  const along = (id: string, u: number): Vector3 | null => { const c = curveOf(id); return c && drawn(id) ? c.getPointAt(u, out) : null; };
  const metrics = f.metrics as { varix?: { present?: boolean }; gastricVarix?: { present?: boolean } };
  if (m.at === 'caput') return s.vesselObject(CAPUT_FAN_ID)?.group.visible ? along('C3', 1) : null;
  if (m.at === 'ascites') {
    const ml = s.disease.fluidMl, box = ml >= 340 ? ascitesBox(ml) : null;
    // (low on the patient's right side of the water, clear of the bowel)
    return box ? out.set(box[0] + (box[3] - box[0]) * 0.2, box[1] + (box[4] - box[1]) * 0.35, box[2]) : null;
  }
  if ('vessel' in m.at) return along(m.at.vessel, 0.5);
  const id = m.at.station, st = STATIONS.find((x) => x.id === id) ?? ROUTE_STATIONS.find((x) => x.id === id);
  if (!st) return null;
  if (id === 'organ:spleen') {
    // (on the spleen as it is drawn, grown or not, toward its outer edge: the stomach lies over its middle)
    const o = s.disease.organs.byId.get('spleen');
    if (!o || s.disease.organs.spleenGone > 0.5) return null;
    const box = new Box3().setFromObject(o.toonMesh);
    return s.body.worldToLocal(box.getCenter(out).setX(box.min.x + (box.max.x - box.min.x) * 0.76));
  }
  if (st.kind === 'organ') return st.at(st.u0, out);
  if (st.kind === 'point') {
    if (id === 'VAR' && !metrics.varix?.present) return null;
    if (id === 'GV' && !metrics.gastricVarix?.present) return null;
    return st.at(st.u0, out);
  }
  return drawn(st.vessel!) ? st.at(st.u0, out) : null;
}

/** One patient's figure. `fluid`: the ascites the camera makes room for (both panels of a pair are framed alike). */
async function draw(who: Who, healthy: HealthyProfile, fluid: number | null): Promise<Drawn & { fluid: number }> {
  // lint-ok raw-colour: paper is white
  const twin = new Twin(who.frame, patient.reference, { look: 'light', phone: false, sliced: true, ground: '#FFFFFF' }, who.params);
  try {
    // (the build takes its steps in short turns, so the page keeps drawing and hearing taps meanwhile)
    const turn = turns();
    while (twin.buildStep()) await turn.give();
    const s = twin.scene;
    await s.organsBuilt;
    s.disease.group.remove(s.disease.weep.group);   // (the liver's lymph droplets read as dirt in print)
    s.disease.organs.layAtOnce = true;
    s.setHealthy(healthy);
    s.setBlood({ chevrons: false, keyChevrons: false, collaterals: false });
    const now = clock.now();
    s.setLens('pressure', now, true);
    twin.resize(CSS.w, CSS.h);
    twin.step(now);
    const ml = fluid ?? s.disease.fluidGoalMl;
    s.goTo(wholeShot(ml), { x: 0, y: 0, w: CSS.w, h: CSS.h }, now, 0);
    for (let i = 1; i <= SETTLE_STEPS; i++) { twin.step(now + i * 100); await turn.give(); }
    const most = (navigator.maxTouchPoints || 0) > 1 ? MAX_PIXELS.touch : MAX_PIXELS.desktop;
    const canvas = figureShot.borrow((gl) => {
      const ratio = Math.min(Math.sqrt(most / (CSS.w * CSS.h)), gl.capabilities.maxTextureSize / CSS.h);
      gl.setPixelRatio(ratio); gl.setSize(CSS.w, CSS.h, false);
      s.render(gl);
      return copyOfCanvas(gl.domElement);
    });
    if (!canvas) throw new Error('the figure’s stage is not there');
    const k = canvas.width / CSS.w;
    const at = new Map<string, { x: number; y: number }>();
    s.body.updateWorldMatrix(true, false);
    for (const m of MARKS) {
      const p = placeOf(s, m, who.frame);
      if (!p) continue;
      const q = s.rig.project(s.body.localToWorld(p));
      at.set(m.key, { x: q.x * k, y: q.y * k });
    }
    return { canvas, at, fluid: ml };
  } finally { twin.dispose(); }
}

/** The patient's figure, and with `healthyToo` the healthy adult's beside it, framed alike. The healthy one comes first in the answer. */
export async function drawFigures(who: Who, healthy: HealthyProfile, healthyFrame: EngineFrame, healthyToo: boolean): Promise<Drawn[]> {
  const patientFigure = await draw(who, healthy, null);
  if (!healthyToo) return [patientFigure];
  return [await draw({ frame: healthyFrame, params: null }, healthy, patientFigure.fluid), patientFigure];
}
