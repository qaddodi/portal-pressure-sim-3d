import { useRef } from 'react';
import { UI } from '../strings.generated.ts';
import { useShell } from './store.ts';
import { I } from './icons.tsx';
import { runFeature } from './features.ts';
import { refitFigure, zoomFigure } from './view-actions.ts';
import { zoomInDisabled } from './views.ts';
import { useCircuitTurn } from '../../scene/circuit/pref.ts';
import { ZOOM_SINUSOID } from './words.ts';
import { ZOOM_PILL_VARS, useReaderVars } from './foot-note.ts';
import { Control } from '../surface/Button.tsx';

const z = (id: string) => UI.zoomGroup.find((x) => x.id === id)!;

/** The zoom pill, as index.html has it (#zoomPill): zoom in, zoom out, Fit, and in the Circuit view Turn upright (the 2D stylesheet shows it under `.cmap`). Zoom in is off inside the sinusoid. */
export function ZoomGroup() {
  const view = useShell((s) => s.view);
  const pill = useRef<HTMLDivElement>(null);
  useReaderVars(pill, ZOOM_PILL_VARS);   // (the lifts it rides above are written on the pill itself, never on <html>: foot-note.ts)
  const upright = useCircuitTurn((s) => s.upright);
  // (in the sinusoid, Zoom out and Fit go back to the lobule: their names say where they go)
  const back = view === 'sinusoid';
  return (
    <div ref={pill} className="zoom-pill float-ui stage-blocker" data-glass id="zoomPill" role="group" aria-label="Zoom">
      <Control className="ib" id="zoomIn" disabled={zoomInDisabled(view)} aria-label={z('zoomIn').label ?? undefined}
        title={z('zoomIn').title ?? undefined} onClick={() => zoomFigure('in')}><I n="plus" /></Control>
      <Control className="ib" id="zoomOut" aria-label={back ? ZOOM_SINUSOID.label : z('zoomOut').label ?? undefined}
        title={back ? ZOOM_SINUSOID.out : z('zoomOut').title ?? undefined} onClick={() => zoomFigure('out')}><I n="minus" /></Control>
      <Control className="ib stage-fit" id="zoomFit" aria-label={back ? ZOOM_SINUSOID.label : z('zoomFit').label ?? undefined}
        title={back ? ZOOM_SINUSOID.fit : z('zoomFit').title ?? undefined} onClick={refitFigure}><I n="fit" /></Control>
      <Control className="ib stage-rotate" id="rotateCircuit" aria-pressed={upright} aria-label={z('rotateCircuit').label ?? undefined}
        title={z('rotateCircuit').title ?? undefined} onClick={() => runFeature('rotate', 'Turning the circuit upright')}><I n="rotate" /></Control>
    </div>
  );
}
