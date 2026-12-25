// The rows of the Settings and Help menus: `.menu-group` > `.menu-title` and rows that are the one Row (surface/Row.tsx).
// The menu around them is the one menu shell (surface/Menu.tsx): Settings, Help, From readings and the figure's menus put these rows in it.
// The group and title keep the stylesheet (src/ui/styles); the rows are surface/row.css.
import { useId, type ReactNode } from 'react';
import { Row, type RowEnd } from '../surface/Row.tsx';
import { heading, LEVEL } from '../a11y/headings.tsx';

/** menuSection: a titled group of rows; a group of radios is a radiogroup. */
export function MenuGroup({ title, radios, children }: { title?: string | null; radios?: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <div className="menu-group" role={radios ? 'radiogroup' : 'group'} aria-labelledby={title ? id : undefined}>
      {title ? <div className="menu-title" id={id} {...heading(LEVEL.section)}>{title}</div> : null}
      {children}
    </div>
  );
}

/** menuItem: an icon, the words, a key hint at the end. It is the one row (surface/Row.tsx, UI production audit 2 Dec): a pick shows a check, an on/off with an icon a switch. */
interface MenuItemProps {
  icon?: string; label: string; kb?: string | null; checked?: boolean; onClick?: () => void; title?: string; className?: string; id?: string;
  /** the row opens a page: an arrow at its end (after `kb`, where it has words) */ opens?: boolean;
}
export function MenuItem({ icon, label, kb, checked, onClick, title, className, id, opens }: MenuItemProps) {
  const end: RowEnd | undefined = checked != null ? { kind: icon ? 'switch' : 'check', on: !!checked }
    : kb ? { kind: 'value', text: <span className="rw-kb">{kb}</span>, chevron: opens } : opens ? { kind: 'chevron' } : undefined;
  return <Row id={id} className={className} title={title} lead={icon} name={label} end={end} onClick={onClick} />;
}

/** main.js menuToggle: a row of the Settings menu: an icon, a name, a line under it, and a switch (the one row, surface/Row.tsx). */
export function MenuToggle({ checked, icon, label, sub, title, onChange }: { checked: boolean; icon: string; label: string; sub?: string; title?: string; onChange: (on: boolean) => void }) {
  return <Row lead={icon} name={label} line={sub} title={title} end={{ kind: 'switch', on: checked }} onClick={() => onChange(!checked)} />;
}
