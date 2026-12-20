// THE camera of a procedure's steps, one path for every place a procedure plays on the figure: a talk's slide (procs-link.ts), free play's Watch row and PPG by IR (tests/ir/run.ts), the EUS-PPG
// (tests/endo/eus-run.ts) and a case's look (case/watch.ts). The way in is one glide to the tip's surroundings, then the rig follows the tip; each other step's shot is the step's own subject read
// from its route (cath-shot.ts stepShot via procs-plan.ts tipShot: the BRTO's shunt and balloon, the BATO's afferent vein, the TIPS's tract with the veins it joins), glided to once. The run waits
// for the glide to land (LAND_MS more), so no step moves with the camera on its way.
// Root cause this replaced (Mohammad, 4 Dec: "the camera panning/zooming on figure in BRTO BATO and TIPS in free play is NOT correct"): free play's Watch row read every step's shot name off the
// HVPG catheter's table (way and route: the neck-down HVPG route; tip and fill: the HVPG wedge close-up in the right hepatic vein; work: nothing), so a BRTO in the gastrorenal shunt was framed on the
// right hepatic vein, and its run never waited for the camera. Each runner kept its own copy of this function; now there is one.
import { Vector3 } from 'three';
import { sceneApi } from '../../scene/api.ts';
import type { Room } from '../../scene/camera/room.ts';
import type { Shot } from '../../scene/camera/shots.ts';
import { clock } from '../../clock/frame.ts';
import { tipShot } from './procs-plan.ts';

/** The beat after a step's glide lands before the step moves (original LAND_MS): no step starts with the camera on its way. */
export const LAND_MS = 160;

/** The shot a runner last asked for, so each step's shot is one move, taken once. */
export interface StepCam { name: string; at: number }
export const newStepCam = (): StepCam => ({ name: '', at: 0 });

const V = new Vector3();

/** The frame of step shot `shot` of `kind` with the tip at `tip`: the step's stretch of its own route (null for a shot with no frame: the camera stays). */
export const stepFrame = (shot: string, kind: string, tip: { x: number; y: number; z: number }): Shot | null => tipShot(shot, tip, kind);

/** Frame step shot `shot` of procedure `kind` in `room` (the part of the screen the figure shows clear of every card and sheet). Holds the run until the glide lands. */
export function stepCamera(shot: string, kind: string, last: StepCam, room: Room): void {
  if (!shot) return;
  const tip = sceneApi.procedure.tip(V);
  if (!tip) return;
  // the way in follows the tip as one smooth glide (the rig eases its aim after the point every frame: scene/camera/rig.ts follow); a stop's shot is one move, taken once
  if (shot === 'way') {
    if (last.name !== 'way') {
      const sh = stepFrame(shot, kind, tip);
      if (!sh) return;
      last.name = shot; last.at = clock.now();
      sceneApi.procedure.pause(sceneApi.goToSlide(sh, room) + LAND_MS);
    }
    sceneApi.follow([tip.x, tip.y, tip.z]);
    return;
  }
  if (shot === last.name) return;
  const sh = stepFrame(shot, kind, tip);
  if (!sh) return;
  sceneApi.follow(null);
  last.name = shot; last.at = clock.now();
  sceneApi.procedure.pause(sceneApi.goToSlide(sh, room) + LAND_MS);
}
