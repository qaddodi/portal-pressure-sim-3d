import { Chart } from '../Chart.tsx';
import { WALLS_ARIA, WALLS_BOX, WALLS_COPY, wallsFrame } from './frame.ts';
import '../charts.css';

/** Why a clot before the liver leaves the abdomen dry (the original visual: 'walls'): the intestinal capillary and the hepatic sinusoid, each a panel with its name, a line under it, the wall drawn
 *  on the GPU and two lines of what follows. The panels' classes are the original's (side by side on a wide card, one above the other on a stacked one). */
export function WallsCard({ only }: { only?: unknown }) {   // (`only`: a part of a cut slide shows one of the two)
  return (
    <div className="pz-visual pz-walls" role="img" aria-label={WALLS_ARIA}>
      {(['gut', 'sin'] as const).filter((k) => (only !== 'gut' && only !== 'sin') || only === k).map((k) => (
        <div key={k} className={`pzw-panel${k === 'sin' ? ' sin' : ''}`}>
          <div className="pzw-t">{WALLS_COPY[k].title}</div>
          <div className="pzw-s">{WALLS_COPY[k].sub}</div>
          <div className="pzw-art" data-art={WALLS_BOX.h / WALLS_BOX.w}><Chart tag={`chart:walls-${k}`} deps={[k]} label={WALLS_COPY[k].aria} build={(c) => wallsFrame(k === 'sin', c)} /></div>
          <p className="pzw-c">{WALLS_COPY[k].c1}</p>
          <p className="pzw-c2">{WALLS_COPY[k].c2}</p>
        </div>
      ))}
    </div>
  );
}
