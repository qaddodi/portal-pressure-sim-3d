// What a tap on the figure selects, as the 2D app's pick does (stage.js pick): a vessel opens its card, an organ (liver with its lobe, heart, spleen) opens its card, the belly's
// fluid opens the Ascites instrument, and a tap on nothing puts the selection away. A second tap on what is already selected puts it away (a phone's way to close a card).
import type { FigureHit } from '../../scene/organs/pick.ts';
import { passScenePick, scenePicksHeld, selectStructure, useSelection } from './selection.ts';

/** `pick` lights or clears a vessel in the scene (sceneApi.pick: it also selects the vessel); `picked` is the vessel lit now; `body` is whether the figure is the body (its taps mean something only there). */
export function tapSelect(hit: FigureHit | null, io: { picked: string | null; pick(id: string | null): void; body: boolean }, toggle = true): void {
  // the shunt waiting for its target takes the tap, straight from the figure: a vessel is its target (or not: the targets stay lit), nothing calls it off; an organ is no target and changes nothing
  if (scenePicksHeld()) { if (hit?.type !== 'organ') passScenePick(hit?.type === 'edge' ? hit.id : null); return; }
  const cur = useSelection.getState().sel;
  if (hit?.type === 'edge') { io.pick(toggle && hit.id === io.picked ? null : hit.id); return; }
  if (hit?.type === 'organ') {
    if (cur?.type === 'edge') io.pick(null);
    if (toggle && cur?.type === 'organ' && cur.id === hit.id && (cur.lobe ?? null) === (hit.lobe ?? null)) { selectStructure(null); return; }
    selectStructure(hit.id === 'abdomen' ? { type: 'organ', id: 'abdomen' } : { type: 'organ', id: hit.id, ...(hit.lobe ? { lobe: hit.lobe } : {}) });
    return;
  }
  io.pick(null);
  if (io.body && cur?.type === 'organ') selectStructure(null);
}
