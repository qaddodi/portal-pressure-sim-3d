// The main menu on the 2D app's own markup and class names (menu.js build / sections / deckRow / patientRow): `.umenu` with `.um-top` (the search field and the close button),
// `.um-tabs`, `.um-cols` holding the Present, Patients and Histories lists, `.um-empty` and `.um-foot`. Its stylesheet is 2D's (src/ui/styles). Its frame, head, grab bar, close,
// presence, scrim and placement are the one menu shell's (surface/Menu.tsx): a menu under the menu button that floats, a bottom sheet with a scrim where every surface is a sheet
// (surface/mode.ts), in the page only while open and leaving by `.out`. This file is its content: the search, the tabs and their swipe, the lists, the keyboard and the previews.
// A row opens a talk or a patient; the ⓘ opens the preview under it (`.um-inline`), and a mouse that rests on a row shows the same preview beside the panel (`.um-pv`).
import { hvpgNotMeasurable } from '../../engine/hv-flag.ts';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PRESETS } from '../../engine/hales/portal/scenario.js';
import { builtinDeck, loadBuiltin } from '../../decks/registry.ts';
import { useShell, type MenuTab } from '../shell/store.ts';
import { usePresence } from '../surface/presence.ts';
import { Menu, useMenu } from '../surface/Menu.tsx';
import { CHECK } from '../surface/Row.tsx';
import { Field } from '../surface/parts.tsx';
import { leaveMs, PREVIEW_HIDE_MS, PREVIEW_NEXT_MS, PREVIEW_REST_MS } from '../surface/motion.ts';
import { D_SMALL, LEAVE_SLACK_MS } from '../motion.ts';
import { visibleBottom, type PlaceOpts } from '../shell/place.ts';
import { Chart } from '../charts/Chart.tsx';
import { clamp } from '../tests/copied/num.copied.js';
import { easeArrive, D_FLIP } from '../tests/copied/ease.copied.js';
import { reduced } from '../a11y/motion.ts';
import { glide, type Glide } from './motion.ts';
import { attachTabSwipe, type TabSwipeApi } from '../surface/tab-swipe.ts';
import { readMetric } from '../layout-snap.ts';
import { profileScene, PROF_H } from './profile-frame.ts';
// @ts-ignore plain JS copied from the 2D app
import { SNAPSHOTS } from './snapshots.copied.js';
import { I } from '../shell/icons.tsx';
import { Button } from '../surface/Button.tsx';
import { useUi } from '../ui-store.ts';
import { resumeFor } from '../deck/resume.ts';
import { readMine, type Script } from '../deck/script-library.ts';
import { deckOf } from '../deck/deck-of.ts';
import { openImport } from '../deck/dialogs.ts';
import { W } from '../deck/words.ts';
import { canPresenterView } from '../deck/presenter-link.ts';
import { useScripts, newScript, addStep, removeScript, exportScript, shareScript, shareDeck, shareView, notes, present, presenterView } from '../talk/library.ts';
import { UI } from '../strings.generated.ts';
import { presentTopics, patientGroups, LEVELS, slideCount, type DeckMeta } from './library.ts';
import { loadPatient } from '../patients/index.ts';
import { openFromReadings } from '../readings/FromReadings.tsx';
import { GROUP_WHERE, MENU_TABS, startedWord, fold, filterRows, emptyNoteOf, stepRow, stepTab, wordsOf, chipsOf, type Snap } from './umenu-logic.ts';
import { HISTORIES } from '../histories/index.generated.ts';
import { HistoryPv, openFromMenu } from '../histories/HistoryPv.tsx';
import { stateLine } from '../histories/state-words.ts';
import { lengthWords } from '../histories/state-words.ts';
import '../histories/histories.css';
import { restOpenList, showOpenPanel } from './open-scroll.ts';

import { clock, type TimerId } from '../../clock/frame.ts';
import { Fade, fadeAttrs } from '../fade.tsx';
import { ACTION_NAMES } from '../shell/action-names.ts';
import { OWNS_DRAG } from '../surface/gesture.ts';
const PRESET_SUMMARY: Record<string, string> = Object.fromEntries((PRESETS as { id: string; summary?: string }[]).map((p) => [p.id, p.summary ?? '']));
const TABS = [...(UI.menus.mainMenu.tabs as readonly { id: MenuTab; label: string }[]), { id: 'histories', label: 'Histories' }] as readonly { id: MenuTab; label: string }[];   // (the 2D menu has two lists; the third is this app's)
const TAB_ICON: Record<MenuTab, string> = { present: 'projector', patients: 'scenario', histories: 'clock' };
/** menu.js place: under the menu button, 8 px clear, held 12 px in from the window's sides, kept on its side (cut to the room, never flipped over the button). */
const MENU_AT: PlaceOpts = { margin: 12, flip: false };
/** The preview beside the panel goes as its floating menu does (surface/motion.ts); the one under a row folds shut over 2D --d-small. */
const PV_LEAVE_MS = leaveMs('menu', 'float'), INLINE_LEAVE_MS = D_SMALL + LEAVE_SLACK_MS;

interface Row { key: string; find: string; more: string }

const Btn = ({ icon, label, primary, ghost = true, title, onClick }: { icon?: string; label: string; primary?: boolean; ghost?: boolean; title?: string; onClick(): void }) => (
  <Button kind={primary ? 'primary' : ghost ? 'text' : 'secondary'} quiet={!primary && ghost} icon={icon} title={title} onClick={onClick}>{label}</Button>
);

/** A talk's preview (Mohammad's pick C, 4 Dec 2026, docs/approved/talks-menu.md): its level, slides and minutes over its name, with Presenter view, Copy link and Print notes as small icon
 *  buttons on the name's line; the summary; then Resume (when the talk was left part way) and Restart, or Present, on one row. The objectives are not shown here (the title card carries them). */
function DeckPv({ d, close }: { d: DeckMeta; close(): void }) {
  const n = slideCount(d.id), r = resumeFor(d.id, n);
  const go = (at?: number) => { close(); present(d.id, at); };
  return (
    <div className="um-pv-in pt um-pv-talk">
      <div className="um-pv-h">
        <div className="um-pv-hl">
          <span className="um-pv-meta">{[LEVELS[d.level ?? ''] ?? '', `${n} slides`, d.minutes ? `${d.minutes} min` : ''].filter(Boolean).join(' · ')}</span>
          <h3>{d.title}</h3>
        </div>
        <div className="um-pv-tools">
          {canPresenterView() ? <Button kind="icon" icon="projector" aria-label={W.presenterView} title={W.presenterViewTitle} onClick={() => { presenterView(d.id, r?.at ?? 0); close(); }} /> : null}
          <Button kind="icon" icon="share" aria-label={W.copyLink} title={W.copyLink} onClick={() => shareDeck(d.id)} />
          <Button kind="icon" icon="print" aria-label={W.printNotes} title={W.printNotesTitle} onClick={() => notes(d.id)} />
        </div>
      </div>
      {d.summary ? <p>{d.summary}</p> : null}
      <div className="um-acts um-pv-go">
        {r ? <Btn primary icon="play" label={W.resumeAt(r.at + 1)} onClick={() => go(r.at)} /> : <Btn primary icon="play" label={W.present} onClick={() => go()} />}
        {r ? <Btn ghost={false} label={W.restart} onClick={() => go()} /> : null}
      </div>
    </div>
  );
}

function ScriptPv({ s, close }: { s: Script; close(): void }) {
  const deck = deckOf(s.id);
  return (
    <div className="um-pv-in pt um-pv-talk">
      <div className="um-pv-h">
        <div className="um-pv-hl">
          <span className="um-pv-meta">{`${s.deck ? W.yourDeck : W.yourScript} · ${W.slides(deck ? deck.slides.length : 0)}`}</span>
          <h3>{s.title}</h3>
        </div>
        <div className="um-pv-tools">
          <Button kind="icon" icon="share" aria-label={W.shareLink} title={W.shareLink} onClick={() => shareScript(s)} />
          <Button kind="icon" icon="download" aria-label={W.exportScript} title={W.exportScript} onClick={() => exportScript(s)} />
          <Button kind="icon" icon="print" aria-label={W.printNotes} title={W.printNotes} onClick={() => notes(s.id)} />
        </div>
      </div>
      {s.summary ? <p>{s.summary}</p> : null}
      <div className="um-acts um-pv-go">
        <Btn primary ghost={false} icon="play" label={W.present} onClick={() => { close(); present(s.id); }} />
        {!s.deck ? <Btn ghost={false} label={W.addState} onClick={() => void addStep(s.id)} /> : null}
        <Button kind="danger" onClick={() => void removeScript(s.id)}>{W.del}</Button>
      </div>
    </div>
  );
}

/** menu.js patientPreview: the group and where it sits, the name, the pressure curve from the splanchnic bed to the right atrium (the GPU's, a Chart) with its caption, the chips (HVPG,
 *  PPG, PV, Hepatofugal; coloured by the standing cut-offs) and the summary. A patient with no settled snapshot (one made from readings) has the words alone, as in 2D. */
function PatientPv({ id, label, group }: { id: string; label: string; group: string }) {
  const s = (SNAPSHOTS as Record<string, Snap | undefined>)[id], nm = hvpgNotMeasurable(s?.fp);
  return (
    <div className="um-pv-in pt">
      <span className="um-pv-meta">{`${group} · ${GROUP_WHERE[group] || ''}`}</span>
      <h3>{label}</h3>
      {s ? <span className="hp-cap">Pressure, splanchnic bed to right atrium (0 to 30 mmHg)</span> : null}
      {s ? <div className="hp-prof" aria-hidden="true"><Chart tag="menu-profile" glide={false} deps={[s.P.join(',')]} label={`${label}: pressure from the splanchnic bed to the right atrium`} build={(c) => profileScene(s.P, c)} /></div> : null}
      {/* (the HVPG chip says "not measurable" where the engine said so for the preset: its snapshot carries hvpgValid) */}
      {s ? <span className="hp-facts">{chipsOf(s, nm).map((c) => <span key={c.word} className={c.cls} title={c.title}>{c.word}{c.value ? <b>{c.value}</b> : null}</span>)}</span> : null}
      <p>{PRESET_SUMMARY[id] ?? ''}</p>
    </div>
  );
}

/** The preview that folds open under a row (the ⓘ) and folds shut again. */
function Inline({ open, children }: { open: boolean; children: ReactNode }) {
  const { shown, leaving } = usePresence(open, INLINE_LEAVE_MS);   // (it slides shut as it slid open)
  if (!shown) return null;
  return <div className={`um-inline on${leaving ? ' out' : ''}`}><div>{children}</div></div>;
}

interface ItemProps { k: string; row: Row; filtered: boolean; current?: boolean; info: string; open: boolean; onInfo(): void; onHover(el: HTMLElement | null): void; onPress(): void; lead?: ReactNode; text: string; sub?: ReactNode; metas: ReactNode; pv: ReactNode; isNew?: boolean }
function Item({ k, row, filtered, current, info, open, onInfo, onHover, onPress, lead, text, sub, metas, pv }: ItemProps) {
  return (
    <li {...fadeAttrs(!filtered, 'y')}><div className="fade-in um-li-in">
      <button type="button" className="um-row" data-k={k} data-find={row.find} aria-current={current ? 'true' : undefined} onClick={onPress}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') onHover(e.currentTarget); }} onPointerLeave={() => onHover(null)}
        onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onHover(e.currentTarget); }} onBlur={() => onHover(null)}>
        {lead}<span className="um-t rw-cur">{text}{sub}</span>{metas}{CHECK}
      </button>
      <button type="button" className="um-info" aria-label={`About ${info}`} aria-expanded={open} onClick={onInfo}><I n="info" /></button>
      <Inline open={open}>{pv}</Inline>
    </div></li>
  );
}

/** The tab change's entrance (menu.js setTab): the list's own fade-rise, played again by swapping the class between two names for the same animation. None for a list that was swiped into place. */
export function enterCol(col: HTMLElement | null, still: boolean): void {
  if (!col) return;
  if (still) { col.classList.remove('um-in', 'um-in2'); return; }
  // (Reduce Motion plays it too: its rise is a distance token, 0 there, so it is the fade alone; review A8-01)
  const was = col.classList.contains('um-in');
  col.classList.remove('um-in', 'um-in2'); col.classList.add(was ? 'um-in2' : 'um-in');
}

// The list that was open fades out over the one that comes in (a crossfade at the flip timing), not in one frame.
// It is held in place (absolute, over the room in view, so the menu keeps its size) and taken away when its fade ends.
function ghostCol(panel: HTMLElement, tab: MenuTab): void {
  const cols = panel.querySelector<HTMLElement>('.um-cols'), col = cols?.querySelector<HTMLElement>(`.um-col[data-col="${tab}"]`);
  if (!cols || !col || col.classList.contains('um-peer')) return;
  col.style.top = `${cols.scrollTop}px`; col.style.height = `${readMetric(cols, 'clientHeight')}px`;
  col.classList.add('um-ghost');
  const done = () => { col.classList.remove('um-ghost'); col.style.top = ''; col.style.height = ''; };
  col.addEventListener('animationend', done, { once: true });
  clock.after(done, D_FLIP * 1.5 + LEAVE_SLACK_MS, 'menu-col-ghost');
}

/**
 * The menu's lists on the one tab swipe (2D menu.js swipeTabs): the list beside the open one is put over the room in view at the touch, while it is hidden, so as the drag reaches for it only
 * its class changes (.um-peer); the list that lands and the one that leaves change places in one task (the tab, the peer class and the scroll together). Returns the remover.
 */
function menuTabSwipe(panel: HTMLElement, setTab: (t: MenuTab) => void): () => void {
  const cols = panel.querySelector<HTMLElement>('.um-cols');
  if (!cols) return () => undefined;
  const colOf = (k: MenuTab) => cols.querySelector<HTMLElement>(`.um-col[data-col="${k}"]`);
  const unpeer = (e: HTMLElement | null) => { if (e) { e.style.transform = ''; e.classList.remove('um-peer'); } };
  const clear = (e: HTMLElement | null) => { unpeer(e); if (e) { e.style.top = ''; e.style.height = ''; } };
  let peers: HTMLElement[] = [], w = 0;
  const tab = () => useShell.getState().menuTab;
  const api: TabSwipeApi<MenuTab> = {
    tag: 'menu-swipe',
    enabled: () => true,
    tabs: () => MENU_TABS,
    open: tab,
    width: () => w,
    // (Everything the drag needs from the page is read at the touch, never as the finger moves: the lists' width and the room in view, where the other list shows from.)
    touch: () => {
      w = readMetric(cols, 'clientWidth');
      const top = cols.scrollTop, h = readMetric(cols, 'clientHeight');
      peers = MENU_TABS.filter((k) => k !== tab()).map(colOf).filter((c): c is HTMLElement => !!c && !c.classList.contains('um-peer'));
      for (const c of peers) { c.style.top = `${top}px`; c.style.height = `${h}px`; }
    },
    untouch: () => { for (const c of peers) if (!c.classList.contains('um-peer')) { c.style.top = ''; c.style.height = ''; } },
    active: () => colOf(tab()),
    // (The other list shows from its own top, over the part of the list in view: it lands there. Its place was set at the touch.)
    peer: (id, was) => { unpeer(was); const nb = id ? colOf(id) : null; nb?.classList.add('um-peer'); return nb; },
    land: (id, cur, nb) => {
      cur.style.transform = ''; nb.style.transform = ''; clear(nb); clear(cur);
      // (React writes the same value a moment later; this is the one task that swaps them)
      panel.dataset.tab = id;
      setTab(id);
      cols.scrollTop = 0;
      for (const c of peers) clear(c);
    },
    // (the list that was not reached too: its place was set at the touch, and a list left with a height holds the next one to it)
    back: (cur, nb) => { clear(cur); clear(nb); for (const c of peers) clear(c); },
  };
  return attachTabSwipe(panel, api);
}

export function UMenu() {
  // the shell: open state, presence, the outside press, placement and the pull (sheet or float is surface/mode.ts's one answer)
  const ctl = useMenu('menu', { at: MENU_AT });
  const { ref, open, sheet, shown, close } = ctl;
  const tab = useShell((s) => s.menuTab);
  const still = useRef(false);   // the list was swiped into place: it does not play its entrance again
  const seed = useShell((s) => s.menuQuery);
  const patientId = useShell((s) => s.patientId);
  const now = useUi((s) => s.deck?.id ?? null);
  const version = useScripts((s) => s.version);
  const mine = useMemo(() => readMine(), [version]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [query, setQuery] = useState('');
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [hover, setHover] = useState<{ k: string; el: HTMLElement } | null>(null);
  // (the i button opens a panel under its row: the list eases so the whole panel, buttons and all, is in view, on every row, tab and screen. The panel grows after it opens, a talk's objectives
  //  being read a moment later, so the row is watched while its panel is open and the list eases again to each new foot: the panel's own size is the one number, no guess at its final one)
  useEffect(() => {
    const el = ref.current;
    if (!openRow || !el) return;
    let ro: ResizeObserver | null = null;
    const id = clock.after(() => {
      const li = [...el.querySelectorAll<HTMLElement>('.um-row[data-k]')].find((r) => r.dataset.k === openRow)?.closest<HTMLElement>('li');
      const scroller = sheet ? el.querySelector<HTMLElement>('.um-cols') : li?.closest<HTMLElement>('.um-col');
      if (!li || !scroller) return;
      const show = () => showOpenPanel(scroller, li, !reduced());
      show();
      if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(show); ro.observe(li); }
    }, D_SMALL * 0.25, 'menu-info-reach');
    return () => { clock.cancel(id); ro?.disconnect(); };
  }, [openRow, sheet]);   // eslint-disable-line react-hooks/exhaustive-deps
  const hoverT = useRef<TimerId | null>(null), hideT = useRef<TimerId | null>(null);

  // a menu opened by a link carries its search (menuQuery); every other open starts empty
  useEffect(() => { if (open) { setQuery(seed); setOpenRow(null); setHover(null); useShell.getState().setMenu({ menuQuery: '' }); } }, [open]);   // eslint-disable-line react-hooks/exhaustive-deps
  // a sideways drag pages between Present, Patients and Histories (the one tab swipe, surface/tab-swipe.ts: the open list follows the finger, the next peeks in); the tab change plays
  // the list's entrance unless the swipe has already carried it in (menu.js setTab)
  useEffect(() => {
    const el = ref.current;
    if (!shown || !el) return;
    return menuTabSwipe(el, (t) => { still.current = true; useShell.getState().setMenu({ menuTab: t }); setHover(null); });
  }, [shown]);
  const firstTab = useRef(true), prevTab = useRef(tab);
  useLayoutEffect(() => {
    const was = prevTab.current; prevTab.current = tab;
    if (firstTab.current) { firstTab.current = false; return; }
    const s = still.current; still.current = false;
    ref.current?.querySelector<HTMLElement>(`.um-col[data-col="${tab}"].um-ghost`)?.classList.remove('um-ghost');   // (back to a list that was still leaving: it stays)
    if (!s && was !== tab && ref.current) ghostCol(ref.current, was);
    if (ref.current) enterCol(ref.current.querySelector<HTMLElement>(`.um-col[data-col="${tab}"]`), s);
  }, [tab]);
  // a sheet stays above the keyboard (menu.js fitSheet): the keyboard's height and the room above it, written when the keyboard comes or goes, never per frame
  useEffect(() => {
    const el = ref.current, vv = window.visualViewport;
    if (!shown || !el || !sheet || !vv) return;
    const fit = () => {
      const kb = Math.round(innerHeight - vv.offsetTop - vv.height);
      if (kb > 80) { const room = Math.round(vv.height - 16); el.style.setProperty('--menu-kb', `${kb}px`); el.style.setProperty('--menu-h', `${room}px`); el.classList.toggle('kb-tight', room < 300); }
      else { el.style.removeProperty('--menu-kb'); el.style.removeProperty('--menu-h'); el.classList.remove('kb-tight'); }
    };
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }, [shown, sheet]);
  useEffect(() => {   // a key typed over the figure goes to the search field (menu.js typed)
    if (!open) return;
    const typed = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (!ref.current || ref.current.contains(t) || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || e.key === ' ' || t?.closest?.(`${OWNS_DRAG}, .sf-layer`)) return;
      if (e.key === '/') e.preventDefault();
      ref.current.querySelector<HTMLInputElement>('.um-q')?.focus();
    };
    addEventListener('keydown', typed, true);
    return () => removeEventListener('keydown', typed, true);
  }, [open]);
  useEffect(() => {   // it opens on the search (a mouse) or the close button (a sheet, a finger), and scrolls the patient or talk now showing into view
    const el = ref.current;
    if (!open || !el) return;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    el.querySelector<HTMLElement>(sheet || !fine ? '.um-x' : '.um-q')?.focus({ preventScroll: true });
    el.querySelector(`.um-col[data-col="${tab}"] .um-row[aria-current="true"]`)?.scrollIntoView({ block: 'nearest' });
    const list = el.querySelector<HTMLElement>(`.um-col[data-col="${tab}"]`);
    if (list) restOpenList(sheet ? el.querySelector<HTMLElement>('.um-cols') ?? list : list, list);   // (and rests on a row's top, so none is cut under the tabs)
  }, [open]);   // eslint-disable-line react-hooks/exhaustive-deps

  const topics = useMemo(() => presentTopics(), []);
  const groups = useMemo(() => patientGroups(), []);
  const historyGroups = useMemo(() => { const out: { group: string; where: string; rows: typeof HISTORIES[number][] }[] = []; for (const h of HISTORIES) { let g = out.find((x) => x.group === h.group); if (!g) out.push(g = { group: h.group, where: h.where, rows: [] }); g.rows.push(h); } return out; }, []);
  const presentRows = useMemo<Row[]>(() => [
    ...topics.flatMap((t) => t.decks.map((d) => ({ key: 'd:' + d.id, find: fold([d.title, d.short].join(' ')), more: fold(d.summary) }))),
    ...mine.map((s) => ({ key: 's:' + s.id, find: fold([s.title, 'script'].join(' ')), more: fold(s.summary) })),
  ], [topics, mine]);
  const patientRows = useMemo<Row[]>(() => groups.flatMap((g) => g.patients.map((p) => ({ key: 'p:' + p.id, find: fold([p.label, g.group, GROUP_WHERE[g.group], p.id].join(' ')), more: fold(PRESET_SUMMARY[p.id]) }))), [groups]);
  const histRows = useMemo<Row[]>(() => HISTORIES.map((h) => ({ key: 'h:' + h.id, find: fold([h.name, h.group, h.where, stateLine(h.state), h.path].join(' ')), more: fold(h.story) })), []);
  const shownH = useMemo(() => new Set([...filterRows(histRows, query)].map((r) => r.key)), [histRows, query]);
  const shownP = useMemo(() => new Set([...filterRows(presentRows, query)].map((r) => r.key)), [presentRows, query]);
  const shownT = useMemo(() => new Set([...filterRows(patientRows, query)].map((r) => r.key)), [patientRows, query]);
  // (2D menu.js: Work backward's door heads the Patients list)
  const frShown = useMemo(() => [...filterRows([{ key: 'fr', find: fold('From readings work backward enter measured pressures stiffness reverse search scenarios'), more: fold('Enter what you measured and see which lesions could give it') }], query)].length > 0, [query]);
  const words = wordsOf(query).length > 0;
  const counts = { present: shownP.size, patients: shownT.size, histories: shownH.size };
  const here = counts[tab];
  const empty = emptyNoteOf(tab, counts, query);
  const rowOf = (key: string) => (key[0] === 'p' ? patientRows : key[0] === 'h' ? histRows : presentRows).find((r) => r.key === key)!;

  const setTab = (t: MenuTab, focus = false) => {
    useShell.getState().setMenu({ menuTab: t }); setHover(null);
    if (focus) afterCommit(() => ref.current?.querySelector<HTMLElement>(`#umtab-${t}`)?.focus({ preventScroll: true }));
  };
  const visible = (col: Element | null) => [...(col?.querySelectorAll<HTMLElement>('li:not([data-fade="off"]) .um-row') ?? [])].filter((r) => !r.closest('.um-g[data-fade="off"]'));
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const el = ref.current!, q = el.querySelector<HTMLInputElement>('.um-q')!, t = e.target as HTMLElement;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (t === q && q.value) setQuery(''); else close(); return; }
    const col = () => el.querySelector(`.um-col[data-col="${tab}"]`);
    if (t === q) {
      if (e.key === 'Enter') { e.preventDefault(); visible(col())[0]?.click(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); visible(col())[0]?.focus(); }
      return;
    }
    if (t.classList?.contains('um-tab') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); setTab(stepTab(tab, e.key === 'ArrowRight' ? 1 : -1), true); return; }
    const row = t.closest?.('.um-row') as HTMLElement | null;
    if (row && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const list = visible(row.closest('.um-col')), at = stepRow(list.indexOf(row), e.key === 'ArrowDown' ? 1 : -1, list.length);
      if (at < 0) q.focus(); else list[at]?.focus();
    } else if (row && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      const next: MenuTab = stepTab(tab, e.key === 'ArrowRight' ? 1 : -1);
      setTab(next);
      afterCommit(() => visible(el.querySelector(`.um-col[data-col="${next}"]`))[0]?.focus());
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') {
      if (e.key === '/') e.preventDefault();
      q.focus();
    }
  };

  // the preview beside the panel: a mouse that rests on a row for 300 ms (120 ms when one is already up); it goes 220 ms after the mouse leaves both (surface/motion.ts)
  const onHover = (k: string) => (el: HTMLElement | null) => {
    if (sheet || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    clock.cancel(hoverT.current); clock.cancel(hideT.current);
    if (!el) { hideT.current = clock.after(() => setHover(null), PREVIEW_HIDE_MS); return; }
    hoverT.current = clock.after(() => setHover({ k, el }), hover ? PREVIEW_NEXT_MS : PREVIEW_REST_MS);
  };
  useEffect(() => () => { clock.cancel(hoverT.current); clock.cancel(hideT.current); }, []);

  // the preview beside the panel stays in the page while it fades out (menu.js hidePreview), holding the row it showed last
  const pvOn = !!(hover && !sheet && open && hover.el.isConnected);
  const pv = usePresence(pvOn, PV_LEAVE_MS);
  const pvLast = useRef<{ k: string; el: HTMLElement } | null>(null);
  if (!shown) return null;
  const startDeck = (id: string, at: number) => { close(); present(id, at); };
  const pvFor = (k: string): ReactNode => {
    const id = k.slice(2);
    if (k[0] === 'd') { const d = topics.flatMap((t) => t.decks).find((x) => x.id === id); return d ? <DeckPv d={d} close={close} /> : null; }
    if (k[0] === 's') { const s = mine.find((x) => x.id === id); return s ? <ScriptPv s={s} close={close} /> : null; }
    if (k[0] === 'h') { const h = HISTORIES.find((x) => x.id === id); return h ? <HistoryPv h={h} /> : null; }
    const g = groups.find((x) => x.patients.some((p) => p.id === id)); const p = g?.patients.find((x) => x.id === id);
    return g && p ? <PatientPv id={id} label={p.label} group={g.group} /> : null;
  };
  // (a talk's panel opens with its objectives already read, so it lands at its final size and the list eases to its foot once: a talk not yet read is read first, then its panel opens)
  const toggleInfo = (k: string) => {
    if (openRow === k) { setOpenRow(null); return; }
    const id = k[0] === 'd' ? k.slice(2) : '';
    if (id && !builtinDeck(id)) void loadBuiltin(id).then(() => setOpenRow(k), () => setOpenRow(k));
    else setOpenRow(k);
  };

  const deckItem = (d: DeckMeta) => {
    const k = 'd:' + d.id, r = now === d.id ? null : resumeFor(d.id, slideCount(d.id)), name = d.short || d.title;
    return (
      <Item key={k} k={k} row={rowOf(k)} filtered={!shownP.has(k)} current={now === d.id} info={name} open={openRow === k} onInfo={() => toggleInfo(k)} onHover={onHover(k)} onPress={() => startDeck(d.id, r?.at ?? 0)}
        text={name}
        metas={r ? <span className="um-m um-res">{startedWord(r.at, r.n)}</span> : <span className="um-m">{d.minutes} min</span>}
        pv={<DeckPv d={d} close={close} />} />
    );
  };
  const scriptItem = (s: Script) => {
    const k = 's:' + s.id;
    return (
      <Item key={k} k={k} row={rowOf(k)} filtered={!shownP.has(k)} current={now === s.id} info={s.title} open={openRow === k} onInfo={() => toggleInfo(k)} onHover={onHover(k)} onPress={() => startDeck(s.id, 0)}
        text={s.title} metas={<span className="um-m">{W.slides(s.steps ? s.steps.length + 2 : deckOf(s.id)?.slides.length ?? 0)}</span>}
        pv={<ScriptPv s={s} close={close} />} />
    );
  };
  const hiddenGroup = (keys: string[], set: Set<string>) => words && !keys.some((k) => set.has(k));
  const mineHidden = words && (mine.length === 0 || !mine.some((s) => shownP.has('s:' + s.id)));

  const hovered = pvOn ? hover : null;
  if (hovered) pvLast.current = hovered;
  const field = (
    <label className="um-search"><I n="search" />
      <Field className="um-q" type="search" placeholder="Find a talk, patient or history" aria-label="Find a talk, patient or history"
        value={query} onChange={(e) => setQuery(e.target.value)} /><kbd className="um-kb">/</kbd>
    </label>
  );
  const beside = pv.shown && pvLast.current ? (
    <Beside hover={pvLast.current} on={!!hovered} panel={ref.current} make={pvFor} onEnter={() => clock.cancel(hideT.current)} onLeave={() => { hideT.current = clock.after(() => setHover(null), PREVIEW_HIDE_MS); }} />
  ) : null;
  return (
    <Menu id="menu" ctl={ctl} skin="umenu" width="l" label="Menu" title="Menu" closeLabel="Close the menu" field={field} extraCls={words && here > 0 ? 'filtered' : undefined}
      data={{ 'data-tab': tab }} onKeyDown={onKeyDown} beside={beside}>
      <div className="um-tabs" role="tablist" aria-label="Menu">
        {TABS.map((t) => (
          <button key={t.id} type="button" className="um-tab" role="tab" id={`umtab-${t.id}`} data-tab={t.id} aria-selected={tab === t.id} aria-controls={`umcol-${t.id}`} onClick={() => setTab(t.id, true)}><I n={TAB_ICON[t.id]} className="um-hi" /><span>{t.label}</span></button>
        ))}
      </div>
      <div className="um-cols">
        <section className="um-col" data-col="present" id="umcol-present" role="tabpanel" aria-labelledby="umtab-present">
          {topics.map((t) => (
            <Fade key={t.topic} as="div" axis="y" className="um-g" on={!hiddenGroup(t.decks.map((d) => 'd:' + d.id), shownP)}>
              <div className="um-gl" id={`umt-${t.topic}`}><b>{t.label}</b></div>
              <ul aria-labelledby={`umt-${t.topic}`}>{t.decks.map(deckItem)}</ul>
            </Fade>
          ))}
          <Fade as="div" axis="y" className="um-g scripts" on={!mineHidden}>
            <div className="um-gl" id="umt-mine"><b>{W.yourScripts}</b>
              <span className="um-gacts">
                <button type="button" className="um-link" title={W.newTitle} onClick={() => void newScript()}><I n="plus" /><span>{W.yourScriptsNew}</span></button>
                {/* lint-ok raw-button: the Import link as it was; only its glyph changed (download to upload) */}
                <button type="button" className="um-link" title={W.importHint} onClick={openImport}><I n="upload" /><span>{W.yourScriptsImport}</span></button>
              </span>
            </div>
            {mine.length ? <ul aria-labelledby="umt-mine">{mine.map(scriptItem)}</ul> : <p className="um-note">{W.yourScriptsEmpty}</p>}
          </Fade>
          <Fade as="div" axis="y" className="um-g" on={!words || fold('complete book core 12 all talks pdf print').includes(fold(query))}>
            <div className="um-gl" id="umt-book"><b>Complete Book</b><span>Magazine notes · US Letter</span></div>
            <div className="um-acts" style={{ padding: '4px 12px 10px' }}>
              <Btn icon="book-stack" label="Core 12 talks" onClick={() => notes('book-core')} />
              <Btn icon="book-stack" label="All talks" onClick={() => notes('book')} />
            </div>
          </Fade>
        </section>
        <section className="um-col" data-col="patients" id="umcol-patients" role="tabpanel" aria-labelledby="umtab-patients">
          <Fade as="div" axis="y" className="um-g um-fr" on={frShown}><ul><li>
            <button type="button" className="um-row um-fromread" data-k="from-readings" onClick={() => openFromReadings()}>   {/* lint-ok raw-button: a menu row, as it was */}
              <I n="rewind" className="um-play um-frg" /><span className="um-t">From readings</span><span className="um-m">Work backward</span></button>
          </li></ul></Fade>
          {groups.map((g) => (
            <Fade key={g.group} as="div" axis="y" className="um-g" on={!hiddenGroup(g.patients.map((p) => 'p:' + p.id), shownT)}>
              <div className="um-gl" id={`umg-${g.group}`}><b>{g.group}</b><span>{GROUP_WHERE[g.group] || ''}</span></div>
              <ul aria-labelledby={`umg-${g.group}`}>
                {g.patients.map((p) => {
                  const k = 'p:' + p.id;
                  return (
                    <Item key={k} k={k} row={rowOf(k)} filtered={!shownT.has(k)} current={patientId === p.id} info={p.label} open={openRow === k} onInfo={() => toggleInfo(k)} onHover={onHover(k)}
                      onPress={() => { void loadPatient(p.id).then((ok) => { if (ok) close(); }); }}
                      text={p.label} metas={null} pv={<PatientPv id={p.id} label={p.label} group={g.group} />} />
                  );
                })}
              </ul>
            </Fade>
          ))}
        </section>
        <section className="um-col" data-col="histories" id="umcol-histories" role="tabpanel" aria-labelledby="umtab-histories">
          {historyGroups.map((g) => (
            <Fade key={g.group} as="div" axis="y" className="um-g" on={!hiddenGroup(g.rows.map((h) => 'h:' + h.id), shownH)}>
              <div className="um-gl" id={`umh-${g.group}`}><b>{g.group}</b><span>{g.where}</span></div>
              <ul aria-labelledby={`umh-${g.group}`}>
                {g.rows.map((h) => {
                  const k = 'h:' + h.id;
                  return (
                    <Item key={k} k={k} row={rowOf(k)} filtered={!shownH.has(k)} current={patientId === h.id} info={h.name} open={openRow === k} onInfo={() => toggleInfo(k)} onHover={onHover(k)}
                      onPress={() => { void openFromMenu(h.id, false); }}
                      text={h.name} sub={<span className="um-sub">{h.state.map((x, i) => <span key={i}>{i ? ', ' : ''}{x.tone === 'danger' ? <span className="hh-danger">{x.text}</span> : x.text}</span>)}</span>}
                      metas={<span className="um-m">{lengthWords(h.days)}</span>} pv={<HistoryPv h={h} />} />
                  );
                })}
              </ul>
            </Fade>
          ))}
        </section>
      </div>
      <Fade as="p" axis="y" className="um-empty" on={empty.show}><span>{empty.text}</span>
        <Fade as="button" type="button" className="um-link um-other" on={!!empty.other} onClick={() => empty.otherTab && setTab(empty.otherTab, true)}>
          <span>{empty.other}</span><I n="chev-right" /></Fade></Fade>
      <footer className="um-foot">
        <button type="button" className="um-link" onClick={() => { close(); shareView(patientId); }}><I n="share" /><span>{ACTION_NAMES.copyLink.short}</span></button>
        {/* lint-ok raw-button: the Help link as it was; only its handler moved to the shell's own action */}
        <button type="button" className="um-link" onClick={() => useShell.getState().open('help')}><I n="help" /><span>Help</span></button>
        <span className="um-esc">Esc closes</span>
      </footer>
    </Menu>
  );
}

interface Old { id: number; node: ReactNode }
const PV_W = 360;   // the widest preview (a patient's; a talk's is 340, pick C): the room check beside the panel

/**
 * menu.js showPreview / placePreview / pvResize / hidePreview: the preview beside the panel (over its right edge when there is no room), 40 px above the row, kept inside the screen. It is one
 * card for as long as the mouse is on a row: a new row's words fade in over the old (the old ones fade out, `.um-pv-old`, and go after --d-flip), the card glides to its new place by transform
 * and eases to its new height without any height being eased (laid out once at the taller of the two; a clip with the card's own round foot runs from the old height to the new, the words cut
 * at the foot by two opposite translates). Written by the clock as `transform`, `translate` and `scale` only. It comes in and goes by the stylesheet's own `.on` (opacity and a settle by the rise).
 */
function Beside({ hover, on, panel, make, onEnter, onLeave }: { hover: { k: string; el: HTMLElement }; on: boolean; panel: HTMLElement | null; make(k: string): ReactNode; onEnter(): void; onLeave(): void }) {
  const { k, el: row } = hover;
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const geo = useRef({ x: 0, y: 0, h: 0, from: 0, move: null as Glide | null, size: null as (() => void) | null, ready: false });
  // the words on show, and the ones fading out: derived as the hovered row changes (set during render, so no frame shows both in the flow)
  const [st, setSt] = useState<{ k: string; node: ReactNode; fresh: boolean; olds: Old[]; n: number }>(() => ({ k, node: make(k), fresh: true, olds: [], n: 0 }));
  if (st.k !== hover.k) setSt({ k: hover.k, node: make(hover.k), fresh: !live, olds: live ? [...st.olds, { id: st.n, node: st.node }] : [], n: st.n + 1 });
  useEffect(() => {
    if (!st.olds.length) return;
    const ids = st.olds.map((o) => o.id);
    const t = clock.after(() => setSt((s) => ({ ...s, olds: s.olds.filter((o) => !ids.includes(o.id)) })), D_FLIP);   // (.um-pv-old fades out over D_FLIP)
    return () => clock.cancel(t);
  }, [st.olds]);
  // it shows a frame after it is in the page (the stylesheet's opacity and rise settle), and goes the same way
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (on) { void el.offsetWidth; setLive(true); } else setLive(false);
  }, [on]);
  useLayoutEffect(() => {
    const el = ref.current, g = geo.current;
    if (!el || !panel) return;
    const cut = el.firstElementChild as HTMLElement | null, cutin = cut?.firstElementChild as HTMLElement | null, now = cutin?.querySelector<HTMLElement>(':scope > .um-pv-cur');
    const h0 = g.h, h1 = now ? now.offsetHeight : el.offsetHeight;
    g.size?.();   // (a resize still running ends here, as the new one begins)
    // Beside the panel, level with the row; over the other column when there is no room beside it.
    const pr = panel.getBoundingClientRect(), rr = row.getBoundingClientRect();
    let x = pr.right + 8;
    if (x + PV_W > innerWidth - 8) x = Math.max(8, innerWidth - PV_W - 8);   // (no room beside the panel: over its right edge)
    const y = clamp(rr.top - 40, 8, visibleBottom() - h1 - 8);
    // (A card already on show glides by transform from where it is drawn now to its new place.)
    const was = g.ready ? g.y : null;
    g.move?.stop(); g.move = null;
    const put = (yy: number) => { el.style.transform = `translate(${x}px, ${yy}px)`; };
    if (was != null && Math.abs(g.from - y) >= 1) {
      const a = g.from;
      g.move = glide({ ms: D_FLIP, curve: easeArrive, tag: 'menu-preview', apply: (kk) => { g.from = a + (y - a) * kk; put(g.from); } });
    } else { g.from = y; put(y); }
    g.x = x; g.y = y; g.ready = true;
    if (h0 && h1 && Math.abs(h0 - h1) >= 1 && cut && cutin) g.size = pvResize(el, cut, cutin, h0, h1, () => { g.size = null; });
    g.h = h1;
  }, [k, row, panel]);
  useEffect(() => () => { const g = geo.current; g.move?.stop(); g.size?.(); }, []);
  useEffect(() => { row.classList.add('pv-on'); return () => row.classList.remove('pv-on'); }, [row]);
  return (
    <div ref={ref} data-glass={live || undefined} className={`um-pv${live ? ' on' : ''}`} role="region" aria-label="Preview" onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <div className="um-pv-cut"><div className="um-pv-cutin">
        {st.olds.map((o) => <div key={o.id} className="um-pv-old" aria-hidden="true">{o.node}</div>)}
        <div key={st.k} className={`um-pv-cur${st.fresh ? ' um-pv-first' : ''}`}>{st.node}</div>
      </div></div>
    </div>
  );
}

/**
 * menu.js pvResize: the card is laid out once at the taller height H for the change. Its glass moves onto three plates that ride transform only: the top (still, the shorter height p), a flat
 * middle that scales down from it, and the round foot that slides from the old height to the new; the words are cut at the foot by a clip. At the landing the card takes its new height and its
 * own glass back, the same size it is drawn, so nothing moves. Returns the function that ends it at once.
 */
export function pvResize(card: HTMLElement, cut: HTMLElement, cutin: HTMLElement, h0: number, h1: number, over: () => void): () => void {
  const H = Math.max(h0, h1), p = Math.min(h0, h1);
  const R = parseFloat(getComputedStyle(card).borderBottomLeftRadius) || 0, capH = Math.ceil(2 * R + 2);
  if (H - p < 1 || p < 3 * R + 4) { card.style.height = ''; over(); return () => undefined; }
  card.style.height = `${H}px`;
  card.classList.add('pv-resizing');
  // (each plate's clip and square corners are CSS, by its class: um-pv-plate-foot / -mid; nothing painted is written here)
  const plate = (top: number, height: number, kind: string) => {
    const d = document.createElement('i');
    d.className = `um-pv-plate ${kind}`; d.setAttribute('aria-hidden', 'true');
    Object.assign(d.style, { top: `${top}px`, height: `${height}px`, transformOrigin: '50% 0' });
    return d;
  };
  const foot = plate(0, capH, 'um-pv-plate-foot'), mid = plate(p - R, H - p, 'um-pv-plate-mid'), top = plate(0, p, 'um-pv-plate-top');
  card.prepend(top, mid, foot);   // (top under the middle, the foot over both)
  // (the words, old and new, cut at the foot: they never show past the card's glass. The cut, H tall, rides up by what is below the foot and its contents ride down by as much, so the words stand still and only the cut's edge moves.)
  cut.style.height = `${H}px`;
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  let ended = false, run: Glide | null = null;
  const done = () => {
    if (ended) return; ended = true; run?.stop();
    top.remove(); mid.remove(); foot.remove();
    cut.style.height = ''; cut.style.translate = ''; cutin.style.translate = '';
    card.classList.remove('pv-resizing'); card.style.height = '';
    over();
  };
  const apply = (k: number) => {
    foot.style.translate = `0px ${lerp(h0 - capH, h1 - capH, k)}px`;
    mid.style.scale = `1 ${lerp((h0 - p) / (H - p), (h1 - p) / (H - p), k)}`;
    cut.style.translate = `0px ${lerp(h0 - H, h1 - H, k)}px`;
    cutin.style.translate = `0px ${lerp(H - h0, H - h1, k)}px`;
  };
  apply(0);   // (its first frame is drawn from the old height: no frame shows the plates at rest)
  run = glide({ ms: D_FLIP, curve: easeArrive, tag: 'menu-preview', apply, done });
  return done;
}

/** After the commit has painted (a focus that must land on an element React has just shown): the one clock is not asked for a frame, a timer is enough for a focus. */
const afterCommit = (f: () => void) => { clock.after(f, 0); };
