// The figure's right-click menu (owner, 1 Dec; docs/approved/context-menu.md; mock menu-mocks.png A, T, D). A ruled list: the name and its live readings, Open card first, then
// Narrow, Clot, Add shunt, Doppler, Test in IR, Open the lobule where each applies, and a Figure group (Copy figure, Save figure) in every view. On a mouse it stands at the
// pointer; made by a finger it is a sheet at the foot with 44 px rows. It never moves, turns or zooms the figure, and every row is a shortcut to a verb the card has.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSurfaceMode } from '../../surface/mode.ts';
import { usePresence } from '../../surface/presence.ts';
import { useOutsidePress } from '../../surface/outside.ts';
import { sheetRoot } from '../SheetClip.tsx';
import { stageBottom, stageTop } from '../place.ts';
import { useShell } from '../store.ts';
import { useTalkOn } from '../../../state/deck.ts';
import { useUi } from '../../ui-store.ts';
import { figureRowsOwner } from '../room.ts';
import { runFeature } from '../features.ts';
import { copyFigure, saveFigure } from '../figure-image-dom.ts';
import { cardFor, normalizeSel } from '../../action/cards.ts';
import { snapOf, sameSnap, type Snap } from '../../action/snap.ts';
import { appAct } from '../../action/act.ts';
import { envNow } from '../../action/env.ts';
import { edgeAt, edgeValue, EI } from '../../action/read.ts';
import { focusCardVerb } from '../../action/card-keys.ts';
import { useParamsTick } from '../../action/params.ts';
import { useEngine } from '../../../engine/store.ts';
import { useLens } from '../../../scene/lenses/store.ts';
import { closeContextMenu, useContextMenu } from './store.ts';
import { CM_WORDS, flatRows, groupsFor, placeFloat, type CmKind, type CmRowId } from './model.ts';
import './context-menu.css';

/** How long the menu takes to leave (a state change: --d-flip), and the entrance is --d-small. */
const LEAVE_MS = 120;

/** The card's printed state, kept live while the menu is up (the readings roll as the vessel is changed; the card's own hook, ui/action/ActionCard.tsx). */
function useSnap(card: ReturnType<typeof cardFor>): Snap | null {
  const [s, setS] = useState<Snap | null>(() => { const e = envNow(); return e && card ? snapOf(card, e) : null; });
  useEffect(() => {
    if (!card) { setS(null); return; }
    const run = () => { const e = envNow(); if (!e) return; const n = snapOf(card, e); setS((p) => (p && sameSnap(p, n) ? p : n)); };
    run();
    const off = [useEngine.subscribe(run), useParamsTick.subscribe(run), useLens.subscribe(run)];
    return () => off.forEach((f) => f());
  }, [card]);
  return s;
}

/** The mmHg, L/min and mm a vessel reads, as the card prints them. */
function readings(card: NonNullable<ReturnType<typeof cardFor>>, snap: Snap | null): { v: string; u: string }[] {
  const out: { v: string; u: string }[] = [];
  const env = envNow();
  const id = card.edge;
  if (env && id && EI[id] !== undefined && !card.noValue) { const r = edgeValue(edgeAt(id), { ...env, lens: 'pressure' }, false); if (r.u === 'mmHg') out.push({ v: r.v, u: r.u }); }
  if (snap) card.verbs.forEach((v, i) => { if (v.type === 'read' && snap.verbs[i]!.show && (v.unit === 'L/min' || v.unit === 'mm')) out.push({ v: snap.verbs[i]!.text ?? '', u: v.unit }); });
  return out;
}

export function ContextMenu() {
  const at = useContextMenu((s) => s.at), target = useContextMenu((s) => s.target), n = useContextMenu((s) => s.n);
  const mode = useSurfaceMode();
  const open = !!at && !!target;
  const { shown, leaving } = usePresence(open, LEAVE_MS);
  // what was pointed at stays on show while the menu leaves
  const kept = useRef<{ at: NonNullable<typeof at>; target: NonNullable<typeof target> } | null>(null);
  if (at && target) kept.current = { at, target };
  const k = kept.current;
  const card = useMemo(() => (k && k.target.sel ? cardFor(normalizeSel(k.target.sel)) : null), [k?.target]);   // eslint-disable-line react-hooks/exhaustive-deps
  const kind: CmKind = card ? card.sel.type === 'edge' ? 'edge' : card.sel.type === 'lobule' ? 'lobule' : 'organ' : 'empty';
  const snap = useSnap(card);
  const view = useShell((s) => s.view);
  const talk = useTalkOn();
  const device = useUi((s) => s.device);
  const ref = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState(0);
  const sheet = !!k && (mode === 'sheet' || k.at.touch);
  const verbs = useMemo(() => {
    const ids = new Set<string>();
    card?.verbs.forEach((v, i) => { if (v.id && snap?.verbs[i]?.show !== false) ids.add(v.id); });
    return ids;
  }, [card, snap]);
  const groups = useMemo(() => (k ? groupsFor({ kind, view, verbs, edge: card?.edge, touch: k.at.touch, talk, lobuleLayers: view === 'lobule' || view === 'sinusoid' }) : []), [k, view, verbs, card]);
  const rows = useMemo(() => flatRows(groups), [groups]);
  const close = closeContextMenu;
  useOutsidePress(open && !sheet, [ref], close);
  // a new opening starts with Open card hot again
  useEffect(() => { setHot(0); }, [n]);
  // the floating menu stands at the pointer, moved back inside the room between the top bar and the foot. Its size comes from its own resize observer (no layout read), which reports before
  // the first paint, so it is never seen at the corner; its height is cut by the stylesheet (max-height) to the room under the top bar.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!shown || !el || !k || sheet || typeof ResizeObserver !== 'function') return;
    const { x, y } = k.at;
    const put = (w: number, h: number) => {
      const p = placeFloat(x, y, w, h, { left: 8, top: stageTop(8), right: innerWidth - 8, bottom: stageBottom(null) - 8 });
      el.style.translate = `${p.x}px ${p.y}px`;
    };
    const ro = new ResizeObserver((es) => { const b = es[0]?.borderBoxSize?.[0]; if (b) put(b.inlineSize, b.blockSize); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [shown, sheet, n]);   // eslint-disable-line react-hooks/exhaustive-deps
  // the keys: Esc puts it away (and only it: it is the topmost thing), the arrows walk the rows, Enter runs the hot one
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); close(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); setHot((h) => (h + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length); return; }
      if (e.key === 'Enter' && rows[hot]) { e.preventDefault(); e.stopPropagation(); run(rows[hot]!.id); }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });   // (every render: it reads the hot row)
  useEffect(() => { if (open) ref.current?.querySelector<HTMLElement>('[data-hot="true"]')?.focus({ preventScroll: true }); }, [open, hot, n]);
  const root = sheetRoot();
  if (!shown || !k || !root) return null;

  /** Every row but the Figure ones begins with what a click would do (the thing is selected, its card follows); the verb is then the card's own. */
  function run(id: CmRowId): void {
    const t = k!.target;
    close();
    if (id === 'copy') { void copyFigure(); return; }
    if (id === 'save') { void saveFigure(); return; }
    if (id === 'layers') { const kind = figureRowsOwner(device) === 'sheet' ? 'layers' : view === 'lobule' || view === 'sinusoid' ? 'layers' : 'blood'; useShell.getState().open(kind); return; }
    if (id === 'lobule') { runFeature('view:lobule', 'Lobule view'); return; }
    if (id === 'sinusoid') { runFeature('view:sinusoid', 'Sinusoid view'); return; }
    t.open();
    if (id === 'open') return;
    const c = card;
    if (id === 'narrow' || id === 'clot') { if (c) focusCardVerb(c.key, id); return; }
    const v = c?.verbs.find((x) => x.id === id);
    if (v && (v.type === 'button' || v.type === 'link')) v.run(appAct);
  }

  const name = kind === 'empty' ? CM_WORDS.views[view] ?? CM_WORDS.figureView : card?.title ?? '';
  const sub = kind === 'empty' ? CM_WORDS.figureView : null;
  const reads = card && kind === 'edge' ? readings(card, snap) : [];
  let at0 = -1;
  return createPortal(
    <>
      {sheet && <div className={`fcm-scrim${leaving ? ' out' : ''}`} onPointerDown={close} />}
      <div ref={ref} className={`fcm${leaving ? ' leaving' : ''}`} role="menu" aria-label={name} data-mode={sheet ? 'sheet' : 'float'} data-device={k.at.touch ? 'touch' : 'mouse'}
        data-open={open} inert={!open} onContextMenu={(e) => { e.preventDefault(); }} key={n}>
        {sheet && <i className="fcm-grab" aria-hidden="true" />}
        <div className="fcm-head">
          <div className="fcm-name">{name}</div>
          {sub && <div className="fcm-sub">{sub}</div>}
          {reads.length > 0 && <div className="fcm-sub">{reads.map((r, i) => <span key={r.u}>{i > 0 && ' · '}<b>{r.v}</b> {r.u}</span>)}</div>}
        </div>
        {groups.map((g, gi) => (
          <div key={gi} className="fcm-group" role="group" aria-label={g.title ?? undefined}>
            {g.title && <div className="fcm-title">{g.title}</div>}
            {g.rows.map((r) => {
              const i = ++at0;
              return (
                <button key={r.id} type="button" role="menuitem" className="fcm-row" data-hot={hot === i || undefined}
                  onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHot(i); }} onClick={() => run(r.id)}>
                  <span>{r.label}</span>{r.hint && <small>{r.hint}</small>}{r.chev && <span className="fcm-chev" aria-hidden="true">›</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>,
    root,
  );
}
