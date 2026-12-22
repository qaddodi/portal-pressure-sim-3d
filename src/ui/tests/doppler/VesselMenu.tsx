// The Doppler's vessel on the Tests card (M5, 2 Dec): the vessel's full name and a chevron, the list grouped (Portal, Hepatic veins and IVC, Arteries, Shunts and collaterals) in a glass menu
// that stands over the card (a portal on the body). The chosen vessel is told by weight. Its look is the Doppler's own sheet, doppler-card.css.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { VESSEL_GROUPS, vesselLabel, vesselName } from './vessel-groups.ts';
import { usePresence } from '../../surface/presence.ts';
import { markOverScreen } from '../../shell/frost-by-view.ts';
import { useOutsidePress, usePopupOf } from '../../surface/outside.ts';
import { D_SMALL, LEAVE_SLACK_MS } from '../../motion.ts';
import { readBox, readMetric, readStyle } from '../../layout-snap.ts';
import { observeThenFit } from '../../layout/fit-later.ts';
import { ICON_PATHS } from '../../shell/icon-paths.ts';
import { CHECK } from '../../surface/Row.tsx';
import { openLayer } from '../../surface/layers.ts';
import { Control } from '../../surface/Button.tsx';   // (the chosen vessel is told by weight and the one check, as every list: owner's pick, 2 Dec)

/** `side` is the edge of the button the list lines up with: the Tests Doppler's sits at the left of its head ('start'); 'end' lines it up with a right-hand button. */
export function VesselMenu({ value, onPick, side = 'end', className }: { value: string; onPick(id: string): void; side?: 'start' | 'end'; className?: string }): ReactNode {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState<{ top: number; right?: number; left?: number; maxH: number }>({ top: 0, right: 0, maxH: 320 });
  const btn = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null);
  const p = usePresence(open, D_SMALL + LEAVE_SLACK_MS);
  useOutsidePress(open, [btn, pop], () => setOpen(false));
  useLayoutEffect(() => { if (open && pop.current) markOverScreen(pop.current, false); }, [open, p.shown]);
  // (drawn on the body, but the card's: a press on it is a press inside the surface that holds the card, surface/outside.ts)
  usePopupOf(pop, btn);
  // The button's words: the full name when the row leaves it room, else the vessel's abbreviation (CHA, RPV…), never an ellipsis (Mohammad, 4 Dec; vessel-groups.ts vesselLabel). The room is the
  // row's width less everything else in it (the display and the two tools keep their own widths, so the answer never feeds back into itself), and the row's whole width for the line of its
  // own the vessel takes when even the abbreviation has no room beside them; read before the first paint and on every resize.
  const [room, setRoom] = useState({ beside: Infinity, alone: Infinity }), [type, setType] = useState({ size: 16, weight: 600 });
  useLayoutEffect(() => {
    const b = btn.current, row = b?.parentElement;
    if (!b || !row) return;
    const fit = () => {
      const rs = readStyle(row), bs = readStyle(b), icon = b.querySelector('svg');
      const kids = [...row.children].filter((k) => k !== b && readStyle(k).position !== 'absolute' && readStyle(k).display !== 'none') as HTMLElement[];
      const others = kids.reduce((a, k) => a + readMetric(k, 'offsetWidth'), 0) + (parseFloat(rs.columnGap) || 0) * kids.length;
      // (the chevron's set width, its gap and the button's own padding)
      const own = (icon ? parseFloat(readStyle(icon).width) || 0 : 0) + (parseFloat(bs.columnGap) || 0) + (parseFloat(bs.paddingLeft) || 0) + (parseFloat(bs.paddingRight) || 0);
      const alone = readMetric(row, 'clientWidth') - (parseFloat(rs.paddingLeft) || 0) - (parseFloat(rs.paddingRight) || 0) - own;
      setRoom({ beside: alone - others, alone });
      setType({ size: parseFloat(bs.fontSize) || 16, weight: parseFloat(bs.fontWeight) || 600 });
    };
    fit();
    // (later resizes through the shared observer: the pass runs after the delivery, layout/fit-later.ts)
    return observeThenFit([row, ...[...row.children].filter((k) => k !== b)], fit);
  }, []);
  const label = vesselLabel(value, room.beside, type.size, type.weight, room.alone);
  useEffect(() => {
    if (!open) return;
    const items = () => [...(pop.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    const shut = (back: boolean) => { setOpen(false); if (back) btn.current?.focus({ preventScroll: true }); };
    const key = (e: KeyboardEvent) => {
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
    // (the list keeps the keyboard while it is up: a talk's arrows, Home and End wait, I-02; Esc is the layer stack's: it shuts the list and the focus goes back to the button)
    const unhold = openLayer({ id: 'vessel-menu', close: () => shut(true) });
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
      <Control ref={btn} type="button" className={className ? `dop-vbtn ${className}` : 'dop-vbtn'} data-side={side} aria-haspopup="listbox" aria-expanded={open} aria-label="Vessel"
        title={label.short ? vesselName(value) : undefined} onClick={toggle}>
        <span data-short={label.short || undefined}>{label.text}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON_PATHS['chev-down']} /></svg>
      </Control>
      {p.shown ? createPortal(
        <div ref={pop} data-popup data-glass className={`dop-vmenu${p.leaving ? ' leaving' : ''}`}
          role="listbox" aria-label="Vessel" style={{ top: at.top, right: at.right, left: at.left, maxHeight: at.maxH }}>
          {VESSEL_GROUPS.map((g) => (
            <div key={g.group} role="group" aria-label={g.group}>
              <div className="dop-vg">{g.group}</div>
              {g.vessels.map((v) => (
                <Control key={v.id} type="button" role="option" className="dop-vi" aria-selected={v.id === value} aria-current={v.id === value ? 'true' : undefined}
                  onClick={() => { onPick(v.id); setOpen(false); }}><span>{v.name}</span>{CHECK}</Control>
              ))}
            </div>
          ))}
        </div>, document.body) : null}
    </>
  );
}
