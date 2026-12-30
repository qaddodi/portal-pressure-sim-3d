// Figure mode's row in the slide pill (V; docs/approved/figure-mode.md): the word "Figure", what the keys do, and Done. It lies over Back, the count and Next and cross-fades with them.
import { useRef, type CSSProperties } from 'react';
import { useUi, type Figure } from '../ui-store.ts';
import { Control } from '../surface/Button.tsx';
import { W } from './words.ts';

export function FigureKeys({ on, row, at }: { on: Figure | null; /** wide enough to name the keys */ row: boolean; at: CSSProperties }) {
  // (the words stay as they were while the row fades out)
  const last = useRef<Figure>('turn');
  if (on) last.current = on;
  const flat = last.current === 'flat';
  const key = (cap: string, word: string) => <span className="dk-fig-k"><b>{cap}</b> {word}</span>;
  return (
    <div className="dk-fig" role="group" aria-label={W.figureOn} data-on={on ? '' : undefined} data-row={row ? '' : undefined} inert={on ? undefined : true} style={at}>
      <span className="dk-fig-name" role="status">{on ? W.figure : ''}</span>
      {row ? <>
        <i className="dk-fig-sep" aria-hidden="true" />
        {key('← → ↑ ↓', flat ? W.figureMove : W.figureTurn)}
        {flat ? null : key('⇧ arrows', W.figureMove)}
        {key('= −', W.figureZoom)}
        {key('0', W.figureReset)}
      </> : null}
      <Control type="button" className="dk-fig-done" onClick={() => useUi.getState().setFigure(null)}>{W.figureDone}</Control>
    </div>
  );
}
