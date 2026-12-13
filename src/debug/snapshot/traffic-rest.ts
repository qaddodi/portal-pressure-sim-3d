// Whether what still moves in the scene is only motion that never ends (the flow going round, a pool's ripple, a probe's or a catheter's loop) and no change a still picture waits for.
// Pure of the page: host-lib.ts `asleep` hands in what the scene says.

/** What the scene says about its motion. */
export interface MotionFacts {
  /** the systems that are moving (cel.movingSystems) */
  ids: readonly string[];
  /** the figure is the body or the circuit: the lobule and the sinusoid are not in the picture */
  offView: boolean;
  /** the micro parts' reasons for moving, joined with + (cel.microWhy) */
  microWhy: string;
  /** every mover is an ambient one (cel.ambientOnly) */
  sceneAmbient: boolean;
  /** the disease layer's own motion is the pool's ripple, the weep or the rippling surface only (cel.disease.ambientOnly) */
  diseaseAmbient: boolean;
  procsLoopOnly: boolean;
  probesLoopOnly: boolean;
}
/** The micro parts' reasons whose motion is their own traffic: the sinusoid's, and the lobule's when nothing else of it moves. */
const TRAFFIC: ReadonlySet<string> = new Set(['sinus3d', 'lobule3d-traffic']);

export function trafficOnly(m: MotionFacts): boolean {
  const ids = m.ids;
  if (!ids.length || !ids.every((id) => id === 'micro' || id === 'disease' || id === 'flow' || id === 'probes' || id === 'procedures')) return false;
  // (the HVPG catheter's reading ring pulses for as long as it stands, the same: his 12 Dec 9d9eba9a run, HVPG 3 waited 2 x 400 ms on it)
  if (ids.includes('procedures') && !m.procsLoopOnly) return false;
  // (the FibroScan probe's tap and shear waves go round for as long as it stands: NCPH 6 waited 2 x 400 ms on them, 12 Dec)
  if (ids.includes('probes') && !m.probesLoopOnly) return false;
  // (the disease layer is judged on its own motion: the scene's "every mover is ambient" fails for any micro work, so a body slide with a pool's ripple and the lobule's pictures going up
  //  to the GPU out of sight waited 2 x 400 ms on the ripple, Gastric varices 5, 13 Dec headless run)
  const micro = !ids.includes('micro') || m.offView || m.microWhy.split('+').every((w) => TRAFFIC.has(w));
  return micro && (!ids.includes('disease') || m.sceneAmbient || m.diseaseAmbient);
}
