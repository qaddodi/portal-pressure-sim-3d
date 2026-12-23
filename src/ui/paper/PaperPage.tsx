// Settings > Figure for a paper: the four choices, each the one raised control (surface/Seg.tsx), and Save figure.
import { Seg } from '../surface/Seg.tsx';
import { Button, ActionRow } from '../surface/Button.tsx';
import { heading, LEVEL } from '../a11y/headings.tsx';
import { useShell } from '../shell/store.ts';
import { PAPER, ROWS, usePaper } from './options.ts';
import './paper.css';

export function PaperPage() {
  const s = usePaper();
  return (
    <div className="paper-page">
      <small className="fs-hint">{PAPER.hint}</small>
      {ROWS.map((r) => (
        <div key={r.key}>
          <div className="menu-title" {...heading(LEVEL.section)}>{r.label}</div>
          <Seg label={r.label} options={r.options} value={s[r.key]} onChange={(v) => s.set({ [r.key]: v })} />
        </div>
      ))}
      <ActionRow>
        <Button kind="primary" wide disabled={s.busy} onClick={() => { useShell.getState().close(); void import('./save.ts').then((m) => m.saveFigure()); }}>{PAPER.save}</Button>
      </ActionRow>
    </div>
  );
}
