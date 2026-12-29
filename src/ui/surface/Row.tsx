// The one list row (UI production audit, 2 Dec 2026, cause 1: eight row kinds from 28 to 44 px; owner, 2 Dec: "I agree with everything").
// Every menu and list draws its rows with this: a lead (an icon or a colour bar), the name, a quiet line under it, and at most one end:
//   check    a pick in a list: the row you are on is told by weight and a check at its end (owner's pick, 2 Dec), never a wash, a ring or a tile
//   switch   on or off: the one switch (Switch, below), the same in every menu and card
//   chevron  the row opens something (a page, another menu, Settings)
//   value    the row's current value in words, with a chevron when a press opens its choices
// Its look is surface/row.css, the one stylesheet that may paint a row's chosen state (tests/chosen-paint.test.ts). Height: 44 px on every device, the Show menu's approved row.
import type { ReactNode } from 'react';
import { Icon } from '../shell/icons.tsx';
import './row.css';
import { rowRole } from './row-role.ts';
import { ICON_PATHS, ICON_STROKE } from '../shell/icon-paths.ts';
export { rowRole };

export type RowEnd =
  | { kind: 'check'; on: boolean; many?: boolean }
  | { kind: 'switch'; on: boolean }
  | { kind: 'chevron' }
  | { kind: 'value'; text: ReactNode; chevron?: boolean };

export interface RowProps {
  name: ReactNode;
  /** the quiet line under the name */
  line?: ReactNode;
  /** an icon name (shell/icons.tsx) or a node (a lens's colour bar) */
  lead?: string | ReactNode;
  end?: RowEnd;
  onClick?: () => void;
  id?: string;
  title?: string;
  /** a class a feature's own code or a test finds the row by; it never paints the chosen state */
  className?: string;
  disabled?: boolean;
  /** a row that opens or folds something in place below it: whether it is open, and the id of what it opens (aria-expanded, aria-controls) */
  expanded?: boolean;
  controls?: string;
}

/** The check at a chosen row's end, for a list that keeps its own row (UMenu): it shows under [aria-current="true"] as under a checked Row. */
export const CHECK = (
  <svg className="rw-check" viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    fill="none" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" strokeLinejoin="round">
    <path d={ICON_PATHS.check} />
  </svg>
);

function End({ end }: { end?: RowEnd }) {
  if (!end) return null;
  switch (end.kind) {
    case 'check': return CHECK;
    case 'switch': return <Switch on={end.on} className="rw-sw" />;
    case 'chevron': return <Icon n="chev-right" className="rw-chev" />;
    case 'value': return <span className="rw-value">{end.text}{end.chevron ? <Icon n="chev-right" className="rw-chev" /> : null}</span>;
  }
}

export function Row({ name, line, lead, end, onClick, id, title, className, disabled, expanded, controls }: RowProps) {
  const { role, checked } = rowRole(end);
  const leadNode = lead == null ? null : typeof lead === 'string' ? <Icon n={lead} className="rw-lead" /> : <span className="rw-lead">{lead}</span>;
  return (
    <button
      type="button" id={id} title={title} disabled={disabled} role={role} aria-checked={checked} aria-expanded={expanded} aria-controls={controls}
      className={`rw${leadNode ? ' rw-has-lead' : ''}${line ? ' rw-has-line' : ''}${className ? ` ${className}` : ''}`} data-end={end?.kind}
      onClick={onClick}
    >
      {leadNode}
      <span className="rw-name">{name}</span>
      <End end={end} />
      {line ? <span className="rw-line">{line}</span> : null}
    </button>
  );
}

/** A group of check rows: one pick (a radiogroup) under an optional title. */
export function RowGroup({ label, title, children }: { label: string; title?: string; children: ReactNode }) {
  return (
    <div className="rw-group" role="radiogroup" aria-label={label}>
      {title ? <div className="sh-title" aria-hidden="true">{title}</div> : null}
      {children}
    </div>
  );
}

// The one switch (UI production audit, 2 Dec 2026, cause 1; owner: "I agree with everything"). Show's switch was 38 x 22, Settings' 28 x 16, Treat's 34 x 20, Abdomen's
// diuretics 38 x 22 and its albumin 30 x 18 and 26 x 16, each with its own rules, thumb and ease. Every on/off mark in the app is this: one track, one thumb, one ease, one
// forced-colours answer (its rules: the second half of surface/row.css). Drawn, never pressed: the control it sits in is the button with role="switch" and aria-checked (a Row with a switch end,
// a card's toggle row). Two sizes only: `m` in menus and rows, `s` inside a card row that keeps an 18 px line. tests/surface-switch.test.ts.
// It lives beside Row, its first user, so the boot loads no file of its own for it (tests/boot-entry.test.ts counts the files).
export function Switch({ on, size = 'm', className }: { on: boolean; size?: 'm' | 's'; className?: string }) {
  return <span className={className ? `sw ${className}` : 'sw'} data-on={on ? 'true' : 'false'} data-size={size} aria-hidden="true" />;
}
