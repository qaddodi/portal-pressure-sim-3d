// The parts the scope's two views share in the Tests card (docs/approved/instrument-layout.md): the figures, Doppler's approved ruled rows (mock Q) in two columns of two. Their look is endo.css.

export interface Fig { k: string; v: string }

/** "7.9 mm" as the number and its unit ("—" and "Yes" have none). */
export const splitUnit = (s: string): [string, string] => { const i = s.indexOf(' '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };

/** 3 Figures: each column's rows top to bottom (the grid flows by column), the name left and the number right with its unit. */
export function Figures({ cols }: { cols: Fig[][] }) {
  return (
    <dl className="endo-figs">
      {cols.flat().map(({ k, v }) => { const [n, u] = splitUnit(v); return <div key={k}><dt>{k}</dt><dd>{n}{u ? <small>{u}</small> : null}</dd></div>; })}
    </dl>
  );
}
