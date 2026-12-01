// The one Vessel row of the card backs (docs/approved/card-edit.md, Fable rec 14): the Doppler's and the cross-section's, the vessel's full name, the list grouped (Portal, Hepatic veins and IVC,
// Arteries, Shunts and collaterals) in a glass menu that stands over the card (a portal on the body, so a turning card never carries it). The chosen vessel is told by weight.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { VESSEL_GROUPS, vesselName } from './vessel-groups.ts';
import { usePresence } from '../surface/presence.ts';
import { useOutsidePress } from '../surface/outside.ts';
import { D_SMALL, LEAVE_SLACK_MS } from '../motion.ts';
import { readBox } from '../layout-snap.ts';

export function VesselMenu({ value, onPick }: { value: string; onPick(id: string): void }): ReactNode {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState({ top: 0, right: 0, maxH: 320 });
  const btn = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null);
  const p = usePresence(open, D_SMALL + LEAVE_SLACK_MS);
  useOutsidePress(open, [btn, pop], () => setOpen(false));
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); e.stopPropagation(); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [open]);
  const toggle = () => {
    if (!open && btn.current) {
      const r = readBox(btn.current), room = window.innerHeight - r.bottom - 12, above = r.top - 12;
      // (below the row when there is room for most of the list, else above it)
      const up = room < 240 && above > room;
      setAt({ top: up ? Math.max(8, r.top - Math.min(above, 420) - 4) : r.bottom + 4, right: Math.max(8, window.innerWidth - r.right), maxH: Math.min(up ? above : room, 420) });
    }
    setOpen((o) => !o);
  };
  return (
    <>
      <button ref={btn} type="button" className="wg-vbtn" aria-haspopup="listbox" aria-expanded={open} aria-label="Vessel" onClick={toggle}>
        <span>{vesselName(value)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {p.shown ? createPortal(
        <div ref={pop} className={`wg-vmenu${p.leaving ? ' leaving' : ''}`} role="listbox" aria-label="Vessel" style={{ top: at.top, right: at.right, maxHeight: at.maxH }}>
          {VESSEL_GROUPS.map((g) => (
            <div key={g.group} role="group" aria-label={g.group}>
              <div className="wg-vg">{g.group}</div>
              {g.vessels.map((v) => (
                <button key={v.id} type="button" role="option" aria-selected={v.id === value} className="wg-vi" onClick={() => { onPick(v.id); setOpen(false); }}>{v.name}</button>
              ))}
            </div>
          ))}
        </div>, document.body) : null}
    </>
  );
}
