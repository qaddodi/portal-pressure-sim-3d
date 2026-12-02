// The stain pill (owner, 2 Dec 2026: "a stain switcher above the pill for anatomy, lobule, sinusoid ... looks like a pill and has the 4 choices"; he picked mock A, a tissue tile and the
// word, docs/approved/stain-pill.md). It stands 8 px above the view pill, inside .nb-views so it keeps every rule the view pill has (steps aside for a sheet, rides up with a case's bar,
// goes while a talk plays). It shows on the Lobule and the Sinusoid only: the stain does nothing on the Anatomy or the Circuit, so there it is not drawn and the figure keeps its room.
// Not on a screen under 500 px high (a phone held sideways): it would take 50 px of the figure's room, so there the pick stays in Show > Stain (room.ts STAIN_PILL_MIN_H).
// It sets the same pick as Show > Stain (figure-switch.ts setStainPick), so the two never disagree. It fades with the view change (fade.tsx), never pops.
import { UI } from '../strings.generated.ts';
import { fadeAttrs } from '../fade.tsx';
import { useShell } from './store.ts';
import { useUi } from '../ui-store.ts';
import { STAIN_ID, setStainPick, stainOfFigure, type StainPick } from './figure-switch.ts';
import { stainPillOn } from './room.ts';
import { TILES, type TileShape } from './stain-tiles.ts';
import './stain-pill.css';

function Shape({ s }: { s: TileShape }) {
  if (s.k === 'rect') return <rect width="100" height="100" fill={s.fill} />;
  if (s.k === 'circle') return <circle cx={s.x} cy={s.y} r={s.r} fill={s.fill} opacity={s.o} />;
  if (s.k === 'poly') return <polygon points={s.pts} fill={s.fill} />;
  if (s.k === 'line') return <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.stroke} strokeWidth={s.w} />;
  return <circle cx={s.x} cy={s.y} r={s.r} fill="none" stroke={s.stroke} strokeWidth={s.w} />;
}
/** A stain's tile: a tiny micrograph in the stain's own colours (stain-tiles.ts), on a rounded square. Decoration: the word beside it says it. */
export function StainTile({ kind }: { kind: StainPick }) {
  return <span className="ns-tile" aria-hidden="true"><svg viewBox="0 0 100 100" focusable="false">{TILES[kind].map((s, i) => <Shape key={i} s={s} />)}</svg></span>;
}

export function StainPill() {
  const view = useShell((s) => s.view), h = useUi((s) => s.vp.h);
  const at = useShell((s) => stainOfFigure(s.figure));
  return (
    <div className="nb-stain">
      <div className="ns-seg" id="stainSeg" role="group" aria-label={UI.menus.stain[0]!.section} data-stain-pills {...fadeAttrs(stainPillOn(view, h))}>
        {UI.menus.stain.map((r) => {
          const id = STAIN_ID[r.label]!;
          return <button key={id} type="button" data-stain={id} aria-pressed={at === id} title={r.hint} onClick={() => setStainPick(id)}><StainTile kind={id} />{r.label}</button>;
        })}
      </div>
    </div>
  );
}
