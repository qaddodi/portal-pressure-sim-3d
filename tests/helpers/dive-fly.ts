// The real scene flown in node (no GL): the moves of the dive, a frame at a time, and what each frame blurs (dive-pass-through.test.ts, dive-blur-anatomy.test.ts).
import type { Vector3 } from 'three';

export type Scene = {
  resize(w: number, h: number): void; setView(v: string, now: number): void; goTo(shot: unknown, room: unknown, now: number, ms?: number): void; update(now: number): boolean;
  buildMicroIdle: (u?: boolean) => void; microStep(): boolean; diveReady: { step(now: number): void }; passHold: { step(now: number): void; value: number };
  focusNow(): { band: number; whole: number }; micro: { sinus: { focusOpen: number } }; dive: { visible: boolean }; lobule: { field: { softNow: number } };
  rig: { camera: { position: Vector3 } }; livePoint: Vector3; lobuleRest(): number;
};
export interface Frame { k: number; open: number; lobule: boolean; soft: number; d: number; hold: number }
export const FRAME = 1000 / 60;
/** What the frame blurs over the whole screen: the band draws the stronger of the two at its uniform level (render.ts), and the uniform pass the dive's own blur when the band is off. */
export const read = (s: Scene): Frame => {
  const f = s.focusNow();
  return { k: f.band > 0 ? Math.max(f.band, f.whole) : f.whole, open: f.band > 0 ? s.micro.sinus.focusOpen : 0, lobule: s.dive.visible, soft: s.lobule.field.softNow, hold: s.passHold.value,
    d: s.rig.camera.position.distanceTo(s.livePoint) };
};

export async function fly(size: [number, number], moves: [string, number, number?][]): Promise<{ s: Scene; runs: Frame[][] }> {
  const { CelScene } = await import('../../src/scene/scene.ts');
  const { clock } = await import('../../src/clock/frame.ts');
  const { lobuleShot, sinusoidShot } = await import('../../src/scene/lobule/shots.ts');
  const { shortSide } = await import('../../src/scene/sinusoid/portrait.ts');
  const s = new CelScene() as unknown as Scene;
  s.resize(size[0], size[1]);
  const room = { x: 0, y: 0, w: size[0], h: size[1] }, portrait = size[0] < size[1] * 0.95;
  const shot = (v: string) => v === 'body' ? 'play' : v === 'sinusoid' ? sinusoidShot(portrait, shortSide(portrait, room)) : lobuleShot('lobule');
  s.buildMicroIdle = () => {};
  while (!s.microStep()) { /* the micro views built and primed, as the slot does before any dive */ }
  let now = clock.now() + 1000;
  const runs: Frame[][] = [];
  for (const [view, ms, cut] of moves) {
    s.setView(view, now); s.goTo(shot(view), room, now, ms);
    const frames: Frame[] = [];
    // (`cut`: the move is turned after that many ms, by the next entry, mid-flight)
    for (let t = 0; t < (cut ?? ms + 600); t += FRAME) { now += FRAME; s.update(now); s.diveReady.step(now); s.passHold.step(now); frames.push(read(s)); }
    runs.push(frames);
  }
  return { s, runs };
}

