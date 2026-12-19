// The parts the scope's two views share in the Tests card (docs/approved/instrument-layout.md): the figures, Doppler's approved ruled rows (mock Q) in two columns of two. Their look is endo.css.
import { Live, useLiveSel } from '../../live/live.tsx';

/** One figure: its name, and the view's reading for it ("7.9 mm"; read through the pane's live store). */
export interface Fig<V> { k: string; v: (view: V) => string }

/** "7.9 mm" as the number and its unit ("—" and "Yes" have none). */
export const splitUnit = (s: string): [string, string] => { const i = s.indexOf(' '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };

/** One figure row. The number is a slot, written in place; the unit (a small word) is part of the layout and changes only when a dash becomes a reading. */
function FigRow<V>({ k, v }: Fig<V>) {
  const unit = useLiveSel<V, string>((view) => (view ? splitUnit(v(view))[1] : ''));
  return <div><dt>{k}</dt><dd><Live<V> text={(view) => splitUnit(v(view))[0]} />{unit ? <small>{unit}</small> : null}</dd></div>;
}

/** 3 Figures: each column's rows top to bottom (the grid flows by column), the name left and the number right with its unit. */
export function Figures<V>({ cols }: { cols: Fig<V>[][] }) {
  return (
    <dl className="endo-figs">
      {cols.flat().map(({ k, v }) => <FigRow<V> key={k} k={k} v={v} />)}
    </dl>
  );
}
