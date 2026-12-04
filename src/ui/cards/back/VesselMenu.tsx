// The one Vessel row of the card backs (docs/approved/card-edit.md, Fable rec 14): the Doppler's and the cross-section's, the vessel's full name, the list grouped (Portal, Hepatic veins and IVC,
// Arteries, Shunts and collaterals) in a glass menu that stands over the card (a portal on the body, so a turning card never carries it). The chosen vessel is told by weight.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { VESSEL_GROUPS, vesselName } from './vessel-groups.ts';
import { usePresence } from '../../surface/presence.ts';
import { useOutsidePress, usePopupOf } from '../../surface/outside.ts';
import { D_SMALL, LEAVE_SLACK_MS } from '../../motion.ts';
import { readBox } from '../../layout-snap.ts';
import { ICON_PATHS } from '../../shell/icon-paths.ts';
import './flip.css';   // (the button and the list are drawn here; Tests > Doppler opens before any card back, so without this its chevron had no size)
import { CHECK } from '../../surface/Row.tsx';
import { holdKeys } from '../../surface/dialog-stack.ts';   // (the chosen vessel is told by weight and the one check, as every list: owner's pick, 2 Dec)

/** `side` is the edge of the button the list lines up with: the card backs' button sits at the row's right ('end'), the Tests Doppler's at the left of its head ('start'). */
export function VesselMenu({ value, onPick, side = 'end', className }: { value: string; onPick(id: string): void; side?: 'start' | 'end'; className?: string }): ReactNode {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState<{ top: number; right?: number; left?: number; maxH: number }>({ top: 0, right: 0, maxH: 320 });
  const btn = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null);
  const p = usePresence(open, D_SMALL + LEAVE_SLACK_MS);
  useOutsidePress(open, [btn, pop], () => setOpen(false));
  // (drawn on the body, but the card's: a press on it is a press inside the surface that holds the card, surface/outside.ts)
  usePopupOf(pop, btn);
  useEffect(() => {
    if (!open) return;
    const items = () => [...(pop.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    const shut = (back: boolean) => { setOpen(false); if (back) btn.current?.focus({ preventScroll: true }); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { shut(true); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.key === 'Tab') { shut(false); return; }
      // (the arrows walk the list, Home and End go to its ends; Enter and Space press the option focused, as any button)
      const to = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : e.key === 'Home' ? 'first' : e.key === 'End' ? 'last' : 0;
      if (!to) return;
      const list = items(), at = list.indexOf(document.activeElement as HTMLButtonElement);
      if (!list.length) return;
      e.preventDefault(); e.stopPropagation();
      list[to === 'first' ? 0 : to === 'last' ? list.length - 1 : Math.min(list.length - 1, Math.max(0, at < 0 ? (to === 1 ? 0 : list.length - 1) : at + to))]!.focus({ preventScroll: false });
    };
    // The menu is laid where the button was when it opened: if the page moves under it (the card moves, the window changes size) it would stand where nothing is, so it closes. A scroll inside
    // the menu's own list is the list's.
    const away = (e: Event) => { if (e.type === 'scroll' && pop.current && e.target instanceof Node && pop.current.contains(e.target)) return; setOpen(false); };
    // (the list keeps the keyboard while it is up: a talk's Esc, arrows, Home and End wait, I-02)
    const unhold = holdKeys();
    window.addEventListener('keydown', key, true);
    window.addEventListener('scroll', away, true);
    window.addEventListener('resize', away);
    return () => { unhold(); window.removeEventListener('keydown', key, true); window.removeEventListener('scroll', away, true); window.removeEventListener('resize', away); };
  }, [open]);
  // (the chosen vessel, or the first, takes the focus when the menu opens, so the keys work at once)
  useEffect(() => {
    if (!open || !p.shown) return;
    const list = [...(pop.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    (list.find((b) => b.getAttribute('aria-selected') === 'true') ?? list[0])?.focus({ preventScroll: false });
  }, [open, p.shown]);
  const toggle = () => {
    if (!open && btn.current) {
      const r = readBox(btn.current), room = window.innerHeight - r.bottom - 12, above = r.top - 12;
      // (below the row when there is room for most of the list, else above it)
      const up = room < 240 && above > room;
      const top = up ? Math.max(8, r.top - Math.min(above, 420) - 4) : r.bottom + 4, maxH = Math.min(up ? above : room, 420);
      // (the list is 260 px at most: lined up with the button's near edge, and never past the window's)
      setAt(side === 'start' ? { top, left: Math.max(8, Math.min(r.left, window.innerWidth - 260 - 8)), maxH } : { top, right: Math.max(8, window.innerWidth - r.right), maxH });
    }
    setOpen((o) => !o);
  };
  return (
    <>
      <button ref={btn} type="button" className={className ? `wg-vbtn ${className}` : 'wg-vbtn'} data-side={side} aria-haspopup="listbox" aria-expanded={open} aria-label="Vessel" onClick={toggle}>
        <span>{vesselName(value)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON_PATHS['chev-down']} /></svg>
      </button>
      {p.shown ? createPortal(
        <div ref={pop} data-popup data-glass className={`wg-vmenu${p.leaving ? ' leaving' : ''}`}
          role="listbox" aria-label="Vessel" style={{ top: at.top, right: at.right, left: at.left, maxHeight: at.maxH }}>
          {VESSEL_GROUPS.map((g) => (
            <div key={g.group} role="group" aria-label={g.group}>
              <div className="wg-vg">{g.group}</div>
              {g.vessels.map((v) => (
                <button key={v.id} type="button" role="option" className="wg-vi" aria-selected={v.id === value} aria-current={v.id === value ? 'true' : undefined}
                  onClick={() => { onPick(v.id); setOpen(false); }}><span>{v.name}</span>{CHECK}</button>
              ))}
            </div>
          ))}
        </div>, document.body) : null}
    </>
  );
}
