// The figure's right-click menu (owner, 1 Dec; docs/approved/context-menu.md; mock menu-mocks.png A, T, D). A ruled list: the name and its live readings, Open card first, then
// Measure, Disease, Treat and Go where each applies (the second look, "all yes": model.ts). On a mouse it stands at the
// pointer; made by a finger it is a sheet at the foot with 44 px rows. It never moves, turns or zooms the figure, and every row is a shortcut to a verb the card has.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSurfaceMode } from '../../surface/mode.ts';
import { usePresence } from '../../surface/presence.ts';
import { useOutsidePress } from '../../surface/outside.ts';
import { openLayer } from '../../surface/layers.ts';
import { useSheetRoot } from '../SheetClip.tsx';
import { stageBottom, stageTop } from '../place.ts';
import { useShell } from '../store.ts';
import { useTalkOn } from '../../../state/deck.ts';
import { Switch } from '../../surface/Row.tsx';
import { CloseX } from '../../surface/parts.tsx';
import { useUi } from '../../ui-store.ts';
import { showRows } from '../show-rows.ts';
import { runFeature } from '../features.ts';
import { cardFor, normalizeSel, type Verb } from '../../action/cards.ts';
import type { Snap } from '../../action/snap.ts';
import { useSnap } from '../../action/use-snap.ts';
import { appAct } from '../../action/act.ts';
import { envNow } from '../../action/env.ts';
import { edgeAt, edgeValue, EI } from '../../action/read.ts';
import { focusCardVerb } from '../../action/card-keys.ts';
import { updateParams } from '../../action/params.ts';
import { selectStructure } from '../../action/selection.ts';
import { goToView, refitFigure } from '../view-actions.ts';
import { useTests } from '../../tests/store.ts';
import { closeContextMenu, useContextMenu } from './store.ts';
import { CM_WORDS, BACK_ROW, SUBMENUS, flatRows, groupsFor, menuLabel, placeFloat, showAct, submenuKey, submenuPose, type CmKind, type CmRowId, type CmShowState } from './model.ts';
import { useBlood } from '../../../scene/blood/options.ts';
import { setFigureSwitch, setStainPick, setUnitPick, stainOfFigure } from '../figure-switch.ts';
import './context-menu.css';

/** How long the menu takes to leave (a state change: --d-flip), and the entrance is --d-small. */
const LEAVE_MS = 120;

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
  const ref = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState(0);
  const sheet = !!k && (mode === 'sheet' || k.at.touch);
  // what the card shows now: its verbs' ids, their words, the switches that are on, the places it links to
  const shows = useMemo(() => {
    const verbs = new Set<string>(), toggles = new Set<string>(), labels: Record<string, string> = {}, on = new Set<string>(), links: string[] = [], linkVerbs: Extract<Verb, { type: 'link' }>[] = [];
    card?.verbs.forEach((v, i) => {
      const vs = snap?.verbs[i];
      if (vs?.show === false) return;
      if (v.type === 'link') { links.push(v.label ?? ''); linkVerbs.push(v); return; }
      if (!v.id) return;
      verbs.add(v.id);
      if (v.label && !(v.id in labels)) labels[v.id] = menuLabel(v.label, v.short);
      if (v.type === 'toggle') toggles.add(v.id);
      if (v.type === 'toggle' && vs?.on) on.add(v.id);
    });
    return { verbs, toggles, labels, on, links, linkVerbs };
  }, [card, snap]);
  const organ = card?.sel.type === 'organ' ? card.sel.id : undefined;
  const show = showRows(view, useUi((s) => s.vp.h));
  const groups = useMemo(() => (k ? groupsFor({
    kind, view, verbs: shows.verbs, labels: shows.labels, on: shows.on, toggles: shows.toggles, links: shows.links, edge: card?.edge, organ, touch: k.at.touch, talk, show,
  }) : []), [k, view, shows, card, organ, kind, talk, show]);
  // the submenu open in place of the list, by the id of the row that opened it (model.ts SUBMENUS)
  // (`last` is the submenu drawn beside the list: the one open, the one just left while it slides out, or the menu's first chevron row's, so it is drawn and measured before it is ever opened)
  const [page, setPage] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const figure = useShell((s) => s.figure), collaterals = useBlood((s) => s.collaterals);
  const showState: CmShowState = { collaterals, zones: figure.zones, lymph: figure.lymph, bile: figure.bile, stain: stainOfFigure(figure), unit: figure.unit };
  const subId = page ?? last ?? flatRows(groups).find((r) => r.chev)?.id ?? null;
  const subGroups = subId && SUBMENUS[subId] ? [{ title: null, rows: [BACK_ROW] }, ...SUBMENUS[subId]!(show, showState)] : [];
  const rows = flatRows(page ? subGroups : groups);
  const close = closeContextMenu;
  // Esc, from the layer stack: a submenu goes back to the list, the list goes away (read at the press, so it is the render's own page)
  const escRef = useRef<() => void>(() => {});
  escRef.current = () => { if (page) leaveSub(); else close(); };
  useOutsidePress(open && !sheet, [ref], close);
  // a new opening starts with Open card hot again
  useEffect(() => { setHot(0); if (open) { setPage(null); setLast(null); } }, [n, open]);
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
  // the list glides to the height of the pane showing, and the two panes slide (context-menu.css). Their heights are read from one observer's entries, which write only the list's height,
  // the box it does not observe, so each pane's own height is never disturbed.
  const mainIn = useRef<HTMLDivElement>(null), subIn = useRef<HTMLDivElement>(null);
  const [heights, setHeights] = useState<{ main: number | null; sub: number | null }>({ main: null, sub: null });
  useLayoutEffect(() => {
    setHeights({ main: null, sub: null });
    if (!shown || typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver((es) => {
      for (const e of es) {
        const h = e.borderBoxSize?.[0]?.blockSize;
        if (h === undefined) continue;
        const side = e.target === subIn.current ? 'sub' : 'main', v = Math.round(h);
        setHeights((p) => (p[side] === v ? p : { ...p, [side]: v }));
      }
    });
    if (mainIn.current) ro.observe(mainIn.current);
    if (subIn.current) ro.observe(subIn.current);
    return () => ro.disconnect();
  }, [shown, n]);
  // the keys: the arrows walk the rows, Enter runs the hot one (Esc is the layer stack's, below: a submenu goes back to the list, the list goes away)
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      const sub = submenuKey(e.key, { page: !!page, hot: rows[hot] });
      if (sub === 'back') { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); leaveSub(); return; }
      if (sub === 'open') { e.preventDefault(); e.stopPropagation(); run(rows[hot]!.id); return; }
      // (Tab takes the focus out of the menu: the menu goes with it, so its arrows and Enter never act on a page the person has moved on to, I-27)
      if (e.key === 'Tab') { close(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); setHot((h) => (h + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length); return; }
      if (e.key === 'Enter' && rows[hot]) { e.preventDefault(); e.stopPropagation(); run(rows[hot]!.id); }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });   // (every render: it reads the hot row)
  // while it is up the menu keeps the keyboard (a talk waits), and focus that leaves it for anything else on the page puts it away
  useEffect(() => {
    if (!open) return;
    const unhold = openLayer({ id: 'context-menu', close: () => escRef.current() });
    const out = (e: FocusEvent) => { const to = e.relatedTarget as Node | null; if (to && ref.current && !ref.current.contains(to)) close(); };
    const el = ref.current;
    el?.addEventListener('focusout', out);
    return () => { unhold(); el?.removeEventListener('focusout', out); };
  }, [open, shown]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) ref.current?.querySelector<HTMLElement>('[data-hot="true"]')?.focus({ preventScroll: true }); }, [open, hot, n]);
  const root = useSheetRoot();
  if (!shown || !k || !root) return null;

  /** Every row on a thing begins with what a click would do (the thing is selected, its card follows); the verb is then the card's own. The rows on empty space, the instruments that
   *  leave the card, and the steps between views do not select. */
  /** Out of a submenu, back to the list with the row that opened it hot. */
  function leaveSub(): void {
    const from = page;
    setPage(null);
    setHot(Math.max(0, flatRows(groups).findIndex((r) => r.id === from)));
  }

  function run(id: CmRowId): void {
    const t = k!.target, c = card;
    // a chevron row opens its submenu in place; the Back row, a Show switch and a stain pick leave the menu up (a switch is flipped again, a pick changed)
    if (id in SUBMENUS) { setPage(id); setLast(id); setHot(1); return; }
    if (id === 'back') { leaveSub(); return; }
    if (id.startsWith('show:')) {
      const act = showAct(id.slice(5), showState);
      if (act?.do === 'stain') setStainPick(act.pick);
      else if (act?.do === 'unit') setUnitPick(act.pick);
      else if (act) setFigureSwitch(act.key, act.on);
      return;
    }
    close();
    if (id === 'reset') { refitFigure(); return; }
    if (id === 'up') { goToView(view === 'sinusoid' ? 'lobule' : 'anatomic'); return; }
    if (id === 'lobule') { runFeature('view:lobule', 'Open the lobule'); return; }
    if (id === 'sinusoid') { runFeature('view:sinusoid', 'Open the sinusoid'); return; }
    // the HVPG: the IR card measuring, with the catheter wedged (the case's Look closer asks it the same way, case/look-pane.ts). No stent is handed over: the selection goes first.
    if (id === 'hvpg') { selectStructure(null); void import('../../tests/ir/store.ts').then(({ useIr }) => { useIr.getState().askMeasure(); runFeature('ir', 'HVPG'); }); return; }
    // FibroScan on the organ pointed at (the card's own button opens the instrument on whichever organ it last read)
    if (id === 'fibroscan' || id === 'spleen-stiff') { useTests.getState().setFibro(id === 'spleen-stiff' ? 'spleen' : 'liver'); runFeature('fibroscan', CM_WORDS.fibroscan); return; }
    if (id.startsWith('link:')) { shows.linkVerbs[Number(id.slice(5))]?.run(appAct); return; }
    t.open();
    if (id === 'open' || !c) return;
    const i = c.verbs.findIndex((x) => x.id === id), v = c.verbs[i];
    if (!v) return;
    // a slider: the card opens with it ready (Narrow, Clot, Cirrhosis, Fibrosis)
    if (v.type === 'slider') { focusCardVerb(c.key, id); return; }
    // a switch flips as the card's own key does (ActionCard.tsx), and is one History entry
    if (v.type === 'toggle') { const on = shows.on.has(id); updateParams((p) => { v.set(p, !on); return p; }, { label: `${v.hist || v.label} ${on ? 'off' : 'on'}` }); return; }
    if (v.type === 'button') v.run(appAct);
    // (a panel, Edit stent, is the card itself: it is open now)
  }

  const name = kind === 'empty' ? CM_WORDS.views[view] ?? CM_WORDS.figureView : card?.title ?? '';
  const sub = kind === 'empty' ? CM_WORDS.figureView : null;
  const reads = card && kind === 'edge' ? readings(card, snap) : [];
  const pose = submenuPose(page, heights);
  /** The groups of one pane. Only the pane showing holds the hot row (the arrow keys walk its rows); the other is inert while it waits or slides away. */
  const paneGroups = (list: readonly { title: string | null; rows: ReturnType<typeof flatRows> }[], active: boolean) => {
    let at = -1;
    return list.map((g, gi) => (
      <div key={gi} className="fcm-group" role="group" aria-label={g.title ?? undefined}>
        {g.title && <div className="fcm-title">{g.title}</div>}
        {g.rows.map((r) => {
          const i = ++at;
          return (
            <button key={r.id} type="button" role={r.on === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={r.on} className="fcm-row" data-hot={(active && hot === i) || undefined}
              onPointerEnter={(e) => { if (active && e.pointerType === 'mouse') setHot(i); }} onClick={() => run(r.id)}>
              <span>{r.back && <span className="fcm-chev" aria-hidden="true">‹ </span>}{r.label}</span>
              {r.hint && <small>{r.hint}</small>}
              {r.on !== undefined && <Switch on={r.on} />}
              {r.chev && <span className="fcm-chev" aria-hidden="true">›</span>}
            </button>
          );
        })}
      </div>
    ));
  };
  return createPortal(
    <>
      {sheet && <div className={`fcm-scrim${leaving ? ' out' : ''}`} onPointerDown={close} />}
      <div ref={ref} data-glass className={`fcm${leaving ? ' leaving' : ''}`} role="menu" aria-label={name} data-mode={sheet ? 'sheet' : 'float'} data-device={k.at.touch ? 'touch' : 'mouse'}
        data-open={open} inert={!open} onContextMenu={(e) => { e.preventDefault(); }} key={n}>
        <div className="fcm-head">
          <div className="fcm-name">{name}</div>
          {sheet && <CloseX onClose={close} />}
          {sub && <div className="fcm-sub">{sub}</div>}
          {reads.length > 0 && <div className="fcm-sub">{reads.map((r, i) => <span key={r.u}>{i > 0 && ' · '}<b>{r.v}</b> {r.u}</span>)}</div>}
        </div>
        <div className="fcm-list" style={{ height: pose.height ?? undefined }}>
          <div className="fcm-track" data-sub={pose.track === 'sub' ? '' : undefined}>
            <div className="fcm-pane" inert={pose.mainInert} aria-hidden={pose.mainInert}><div ref={mainIn}>{paneGroups(groups, !page)}</div></div>
            <div className="fcm-pane" inert={pose.subInert} aria-hidden={pose.subInert}><div ref={subIn}>{paneGroups(subGroups, !!page)}</div></div>
          </div>
        </div>
      </div>
    </>,
    root,
  );
}
