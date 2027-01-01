// The Settings menu, on the menu markup (main.js openSettings: .menu.app-menu with titled .menu-group sections, its rows the one Row (surface/Row.tsx), the look tiles, the Figure detail steps).
// The rows, in order and words (rows.ts, from the inventory). The same sheet opens from the top bar's gear (a panel under it), from the
// phone's bottom bar (a sheet from the foot) and from the presenter pill's gear (a panel above it). While a talk is on, the Model rows and Reset are left out.
// Model: Advanced physiology is a page of this menu (Advanced.tsx, the panel's own rows); From readings opens its flow in its own menu (readings/FromReadings.tsx).
import { copyText } from '../shell/copy-text.ts';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { UI } from '../strings.generated.ts';
import { useSettings, FIGURE_DETAIL, TEXT_SIZES } from '../../state/settings.ts';
import { useSurfaceMode } from '../surface/mode.ts';
import { Fade } from '../fade.tsx';
import { useSettingsTab, setSettingsTab } from './open-tab.ts';
import { figureDpr } from '../../scene/quality.ts';
import { DEPTH_ROWS, BUILD_PILL_ROW, GRAFT_ROW, WORDS_TOP_ROW } from './depth-rows.ts';
import { needsMotionAsk } from '../../scene/camera/tilt-input.ts';
import { buildLabel, settingsBuildRow, checkWords, type CheckPhase } from '../shell/build-pill.ts';
import { checkForUpdateNow } from '../../pwa/update.ts';
import { useUpdate } from '../../pwa/update-state.ts';
import { loadNewestBuild } from '../../boot/reload.ts';
import { FigurePresets, useFigurePreset } from './FigurePresets.tsx';
import { MORE_NOW, MORE_PAGE_TITLE } from './preset-rows.ts';
import type { LookChoice } from '../../looks/looks.ts';
import { useShell } from '../shell/store.ts';
import { useUi } from '../ui-store.ts';
import { MenuGroup, MenuItem, MenuToggle } from '../shell/Menu.tsx';
import { Menu, type MenuPage } from '../surface/Menu.tsx';
import { Seg } from '../surface/Seg.tsx';
import { HelpRows } from '../shell/HelpSheets.tsx';
import { I, Icon } from '../shell/icons.tsx';
import { barRowsInSettings } from '../shell/room.ts';
import { FULLSCREEN, CAPTURE, RECORD } from '../shell/words.ts';
import { PAPER } from '../paper/options.ts';
import { PaperPage } from '../paper/PaperPage.tsx';
import { useRecording, recordAvailable, toggleRecording, warmRecording, recordRow } from '../capture/record-model.ts';
import { copyReport } from '../shell/copy-report.ts';
import { giveLink } from '../shell/give-link.ts';
import { shareLinkNow } from '../shell/share-wire.ts';
import { SHARE_WORDS } from '../shell/share.ts';
import { ACTION_NAMES } from '../shell/action-names.ts';
import { SECTIONS, TABS, TEXT_SIZE_ROW, settingsRow, type Row, type Section, type TabId } from './rows.ts';
import './settings-tabs.css';
import { Advanced } from './Advanced.tsx';
import { FlowGroup, LabelsGroup } from './LabelsGroup.tsx';
import { FromReadings, FR_WORDS, openFromReadings, warmFromReadings } from '../readings/FromReadings.tsx';
import { useTalkOn } from '../../state/deck.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import { Control } from '../surface/Button.tsx';
import { heading, LEVEL } from '../a11y/headings.tsx';

const ICON: Record<string, string> = {
  Help: 'help', 'Enter full screen': 'fullscreen', 'Blur effect': 'glass', 'Sharp while moving': 'motion', 'Keyboard shortcuts': 'keyboard',
  'Advanced physiology': 'sliders', 'Show frame rate': 'frames', 'Show frame breakdown': 'breakdown', 'Reset everything…': 'reset' };
const SWITCH: Record<string, 'blur' | 'sharpMoving' | 'keys' | 'showFps' | 'showBreakdown'> = { 'Blur effect': 'blur', 'Sharp while moving': 'sharpMoving', 'Keyboard shortcuts': 'keys', 'Show frame rate': 'showFps', 'Show frame breakdown': 'showBreakdown' };

function Switch({ row }: { row: Row }) {
  const key = SWITCH[row.label];
  const on = useSettings((s) => s[key]);
  return <MenuToggle checked={on} icon={ICON[row.label] ?? 'info'} label={row.label} sub={row.hint} onChange={(v) => useSettings.getState().set(key, v)} />;
}

/**
 * Figure detail (controls audit, 2 Dec 2026): Soft | Standard | Sharp, the one raised `Seg`, each part saying in its title what it draws at on THIS screen (quality.ts: on a 2x Mac or
 * iPad Standard and Sharp are both 2x). It was - | name | +, which skipped a step that changed nothing.
 */
function FigureDetail() {
  const at = useSettings((s) => s.figureDetail);
  const device = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
  const options = FIGURE_DETAIL.map((f, i) => ({ value: String(i), label: f.name, title: `${f.name}: draws at ${figureDpr(i, true, false, device)}x on this screen` }));
  return (
    <>
      <div className="menu-title" {...heading(LEVEL.section)}>Figure detail</div>
      <Seg className="fig-mp" label="Figure detail" options={options} value={String(Math.max(0, Math.min(FIGURE_DETAIL.length - 1, at)))}
        onChange={(v) => useSettings.getState().set('figureDetail', Number(v))} />
    </>
  );
}


/** Teaching card on top (settings.ts wordsTop): a phone's or a tablet's choice of which card stands on top in a talk. */
function WordsTopRow() {
  const on = useSettings((s) => s.wordsTop);
  return <MenuToggle checked={on} icon={WORDS_TOP_ROW.icon} label={WORDS_TOP_ROW.label} title={WORDS_TOP_ROW.hint} onChange={(v) => useSettings.getState().set('wordsTop', v)} />;
}

/** Living-donor graft (settings.ts graftTools): the one way to the graft's tab and orders for a patient who has none. */
function GraftRow() {
  const on = useSettings((s) => s.graftTools);
  return <MenuToggle checked={on} icon={GRAFT_ROW.icon} label={GRAFT_ROW.label} sub={GRAFT_ROW.hint} onChange={(v) => useSettings.getState().set('graftTools', v)} />;
}

/** Preview pill (3D only, preview builds only): the switch for the orange tab at the top edge. The build itself is the first row of Settings (BuildRow), pill shown or not. */
function BuildPillRow() {
  const on = useSettings((s) => s.showBuildPill);
  return <MenuToggle checked={on} icon={BUILD_PILL_ROW.icon} label={BUILD_PILL_ROW.label} sub={BUILD_PILL_ROW.hint} onChange={(v) => useSettings.getState().set('showBuildPill', v)} />;
}

/**
 * The first row of Settings (3D only, preview builds only): the build this page runs, ONE row on every screen size, with its two actions as icons at its end: copy (the build's
 * commit, to the clipboard; the icon turns to a check for a moment) and refresh (loads the newest build as the pill's tap does, boot/reload.ts, and comes back to this screen).
 * When a newer build exists the row takes the accent and the refresh action names itself "Update now"; nothing reloads by itself.
 */
function BuildRow() {
  const newer = useUpdate((u) => u.commit);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [phase, setPhase] = useState<CheckPhase>('idle');
  const timer = useRef<TimerId | null>(null);
  const checkTimer = useRef<TimerId | null>(null);
  const commit = buildLabel(import.meta.env.VITE_BUILD as string | undefined);
  const { text, action } = settingsBuildRow(commit, newer, busy);
  const reload = () => { if (busy) return; setBusy(true); void loadNewestBuild(); };
  const copy = () => {
    const done = () => { setCopied(true); if (timer.current !== null) clock.cancel(timer.current); timer.current = clock.after(() => setCopied(false), 1600); };
    void copyText(commit || 'local').then((ok) => { if (ok) done(); });
  };
  // Check for updates: asks the host now, says the answer in the row's words for a moment, never reloads (the row's Update now is the only way in).
  const check = () => {
    if (phase === 'checking') return;
    setPhase('checking');
    void checkForUpdateNow().then((a) => {
      setPhase(a.kind);
      if (checkTimer.current !== null) clock.cancel(checkTimer.current);
      if (a.kind !== 'newer') checkTimer.current = clock.after(() => setPhase('idle'), 2600);
    });
  };
  useEffect(() => () => { if (timer.current !== null) clock.cancel(timer.current); if (checkTimer.current !== null) clock.cancel(checkTimer.current); }, []);
  // The row's three actions, one button element: copy the commit, ask the host for the newest build, reload to the newest.
  const acts = [
    { id: 'copy', label: copied ? 'Build copied' : 'Copy build', title: 'Copy the build number', icon: copied ? 'check' : 'copy', text: null, run: copy },
    { id: 'check', label: 'Check for updates', title: 'Ask the host for the newest build number', icon: 'cloud-check', text: null, run: check },
    { id: 'reload', label: action ?? 'Refresh', title: BUILD_PILL_ROW.updateHint, icon: 'refresh', text: action, run: reload },
  ] as const;
  return (
    <div className={`menu-item menu-static build-row${newer !== null ? ' upd-ready' : ''}`} id="settings-build">
      <I n="info" className="mi-ic" /><span className="bt-text" aria-live="polite">{checkWords(phase) ?? text}</span>
      <span className="bt-acts">
        {acts.map((a) => (
          <Control key={a.id} type="button" className="bt-act" aria-label={a.label} title={a.title} onClick={a.run}>
            <Icon n={a.icon} />{a.text !== null ? <span>{a.text}</span> : null}
          </Control>
        ))}
      </span>
    </div>
  );
}

function useFullscreen() {
  const [on, setOn] = useState(false);
  useEffect(() => { const f = () => setOn(!!document.fullscreenElement); f(); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  const can = typeof document !== 'undefined' && !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen;
  return { on, can, toggle: () => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined); } };
}

/** Capture screen (3D only): one picture of the whole screen, for troubleshooting. The sheet lets go first, so it is not in the picture; the code is fetched when the row is first tapped. */
function CaptureRow({ paper, children }: { paper(): void; children?: ReactNode }) {
  const talk = useTalkOn();
  const touch = typeof navigator !== 'undefined' && (navigator.maxTouchPoints || 0) > 1;
  return (<>
    {/* (a talk has no menu of patients, where the view's link lives, so its own is here) */}
    {talk ? (
      <MenuItem icon="share" label={ACTION_NAMES.copyLink.short} title={CAPTURE.linkHint} onClick={() => { giveLink(shareLinkNow(), SHARE_WORDS.copied); useShell.getState().close(); }} />
    ) : null}
    <MenuItem icon="camera" label={CAPTURE.row} kb={touch ? null : '⌥⇧S'} title={CAPTURE.hint} onClick={() => { void import('../capture/capture.ts').then((m) => m.captureScreen({ settle: true })); }} />
    <MenuItem icon="download" label={PAPER.title} title={PAPER.hint} onClick={paper} opens />
    <RecordRow touch={touch} />
    {children}
    {talk ? <MenuItem icon="deck" label={CAPTURE.deckRow} title={CAPTURE.deckHint} onClick={() => { void import('../capture/capture-deck.ts').then((m) => m.captureThisDeck()); }} /> : null}
  </>);
}

// Record window: a video of this window. Shown only where the browser can share a window and write video (iPhone and older browsers: not at all).
// While recording the row is Stop, in the colour of a warning; the press runs inside the tap (record.ts has no import() before the browser's question).
function RecordRow({ touch }: { touch: boolean }) {
  const phase = useRecording((s) => s.phase);
  // (the recording code is fetched as Settings opens, so the press is not waiting on it)
  useEffect(() => { void warmRecording(); }, []);
  if (!recordAvailable()) return null;
  const on = phase === 'recording';
  const label = recordRow(phase, RECORD), kb = touch || phase !== 'idle' ? null : '⌥⇧R';
  return (
    <MenuItem
      icon={on ? 'stop' : 'record'} label={label} kb={kb} title={on ? RECORD.stopHint : RECORD.hint}
      className={on ? 'rec-on' : undefined} onClick={() => { void toggleRecording(); }}
    />
  );
}

type PageId = 'help' | 'advanced' | 'figure' | 'paper';
function Item({ row, push }: { row: Row; push(p: PageId): void }) {
  const close = () => useShell.getState().close();
  const fs = useFullscreen();
  const l = row.label;
  if (l === 'Copy feedback report') return <MenuItem icon="copy" label={l} onClick={() => { close(); void copyReport(); }} />;
  if (l === 'Enter full screen') {
    if (!fs.can) return /iPhone|iPod/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches ? <small className="mm-role-note fs-hint">{FULLSCREEN.iphone}</small> : null;
    return <MenuItem icon={fs.on ? 'fullscreen-exit' : 'fullscreen'} label={fs.on ? FULLSCREEN.exit : FULLSCREEN.enter} title={FULLSCREEN.hint} onClick={fs.toggle} />;
  }
  const go = () => {
    if (l === 'Help') push('help');
    else if (l === 'Reset everything…') useShell.getState().showDialog('reset');
    else if (l === 'Advanced physiology') push('advanced');
  };
  return <MenuItem icon={ICON[l] ?? 'info'} label={l} onClick={go} opens={l === 'Help' || l === 'Advanced physiology'} />;
}

/** The looks as a grid of tiles, each drawing its look (a ground, a card on it, two lines of ink and a bar of the accent); System shows Light and Dark side by side. */
const half = (id: string) => <i className="look-half" data-look={id}><i className="look-card"><b /><b className="short" /><u /></i></i>;
function Looks({ names }: { names: Row[] }) {
  const cur = useSettings((s) => s.look);
  return (
    <div className="look-grid" role="group" aria-label="Appearance">
      {names.map((row) => {
        const id = row.label.toLowerCase() as LookChoice;
        return (
          <Control key={id} type="button" className="look-tile" data-look={id} aria-pressed={cur === id} onClick={() => useSettings.getState().setLook(id)}>
            <span className="look-chip" aria-hidden="true">{id === 'system' ? <>{half('light')}{half('dark')}</> : half(id)}</span><span className="look-name">{row.label}</span><i className="look-spin" aria-hidden="true" />
          </Control>
        );
      })}
    </div>
  );
}

/** Figure depth (3D only): the five switches that go beyond the base figure, each on its own so the figure can be compared with it (depth-rows.ts). */
function DepthGroup() {
  return (
    <MenuGroup title="Figure depth">
      {DEPTH_ROWS.map((r) => <DepthSwitch key={r.key} row={r} />)}
    </MenuGroup>
  );
}
function DepthSwitch({ row }: { row: (typeof DEPTH_ROWS)[number] }) {
  // Gentle tilt on a device that asks before it reads its motion (iOS): off until the person turns it on here (owner, 28 Nov), and that tap is where iOS asks
  const asks = row.key === 'tilt' && needsMotionAsk();
  const on = useSettings((s) => s[row.key] && (!asks || s.tiltMotion));
  const change = (v: boolean) => {
    const st = useSettings.getState();
    if (!asks) { st.set(row.key, v); return; }
    if (v) st.set('tilt', true);
    st.set('tiltMotion', v);
  };
  return <MenuToggle checked={on} icon={row.icon} label={row.label} sub={asks ? row.hintAsk ?? row.hint : row.hint} onChange={change} />;
}

/** The page behind Figure's "More" row (review R6): the nine switches the presets set, each on its own, as the sheet showed them before the presets. Changing one reads as Custom on the main page. */
function FigureMore() {
  const at = useFigurePreset();
  return (<>
    <small className="fs-hint">{MORE_NOW(at)}</small>
    <MenuGroup title="Display">
      <Switch row={settingsRow('Display', 'Blur effect')} />
      <FigureDetail />
      <Switch row={settingsRow('Display', 'Sharp while moving')} />
    </MenuGroup>
    <DepthGroup />
  </>);
}

/** Text size (mock C, 25 Dec): the words on a talk's teaching cards at their size, or about a fifth bigger. */
function TextSizeGroup() {
  const at = useSettings((s) => s.textSize);
  return (
    <MenuGroup title={TEXT_SIZE_ROW.label}>
      <div className="seg full menu-seg set-textsize" role="group" aria-label={TEXT_SIZE_ROW.label}>
        {TEXT_SIZES.map((v) => (
          <Control key={v} type="button" title={TEXT_SIZE_ROW.hint} aria-pressed={at === v} onClick={() => useSettings.getState().set('textSize', v)}>{TEXT_SIZE_ROW.names[v]}</Control>
        ))}
      </div>
    </MenuGroup>
  );
}

export function SettingsSheet({ place = 'top' }: { place?: 'top' | 'bar' }) {
  const talk = useTalkOn();
  const device = useUi((s) => s.device);
  const phone = barRowsInSettings(device);
  const sheet = useSurfaceMode() === 'sheet';
  const label = UI.topbar.find((t) => t.id === 'btnSettings')!.label!;
  // Help and the rest are pages inside this menu: they slide in over the rows with a back row, and the menu stays open
  const [pageId, setPageId] = useState<PageId | null>(null);
  const open = useShell((s) => s.sheet === 'settings');
  const tab = useSettingsTab((s) => s.tab);
  useEffect(() => { if (!open) setPageId(null); else void warmFromReadings().catch(() => undefined); }, [open]);   // (From readings is loaded by the time its row is tapped)
  const back = () => setPageId(null);
  const sub = pageId === 'help' ? { title: 'Help', body: <HelpRows /> } : pageId === 'advanced' ? { title: 'Advanced physiology', body: <Advanced /> }
    : pageId === 'figure' ? { title: MORE_PAGE_TITLE, body: <FigureMore /> } : pageId === 'paper' ? { title: PAPER.title, body: <PaperPage /> } : null;
  const page: MenuPage | null = sub ? { back: label, ...sub } : null;
  const preview = import.meta.env.VITE_CHANNEL === 'preview';
  const rowOf = ({ row }: { row: Row }) => {
    if (row.label.startsWith('Figure detail: ') || row.label === 'Blur effect' || row.label === 'Sharp while moving') return null;   // (under Each figure switch: FigureMore)
    if (row.label === 'Figure detail') return <FigurePresets key={row.label} onMore={() => setPageId('figure')} />;
    if (row.kind === 'switch') return <Switch key={row.label} row={row} />;
    return <Item key={row.label} row={row} push={setPageId} />;
  };
  const section = (sec: Section) => {
    const rows = sec.rows.filter((r) => !(r.phone && !phone) && !(r.talk === false && talk));
    if (!rows.length) return null;
    const first = sec.tab === 'look' && sec.title === null;
    return (
      <MenuGroup key={sec.title ?? rows[0]!.row.label} title={sec.title}>
        {first && device !== 'desktop' ? <WordsTopRow /> : null}
        {sec.title === 'Appearance' ? <Looks names={rows.map((r) => r.row)} />
          : sec.title === 'Capture' ? <CaptureRow paper={() => setPageId('paper')}>{rows.map(rowOf)}</CaptureRow> : rows.map(rowOf)}
        {sec.title === 'Diagnostics' && preview ? <BuildPillRow /> : null}
        {sec.title === 'Model' ? <MenuItem icon="rewind" label={FR_WORDS.title} kb={FR_WORDS.sub} title={FR_WORDS.hint} onClick={openFromReadings} opens /> : null}
        {sec.title === 'Model' ? <GraftRow /> : null}
      </MenuGroup>
    );
  };
  const panel = (id: TabId) => (<>
    {/* (the build is the first thing on the tab Settings opens on, preview builds only) */}
    {id === 'look' && preview ? <MenuGroup><BuildRow /></MenuGroup> : null}
    {SECTIONS.filter((s) => s.tab === id).map((s) => <Fragment key={s.title ?? s.rows[0]!.row.label}>
      {section(s)}
      {s.title === 'Appearance' ? <TextSizeGroup /> : null}
      {s.title === 'Figure' ? <><FlowGroup /><LabelsGroup /></> : null}
    </Fragment>)}
  </>);
  // (a floating menu that stands above its button was placed by its height: its tabs stand at one height there, so it never slides over the button)
  const level = place === 'bar' && !sheet;
  return (<>
    <Menu id="settings" label={label} title={label} cls="app-menu" width="m" align="end" side={place === 'bar' ? 'above' : 'below'} page={page} onBack={back}>
      <div className="seg full menu-seg set-tabbar" role="group" aria-label="Settings sections">
        {TABS.map((t) => <Control key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setSettingsTab(t.id)}>{t.label}</Control>)}
      </div>
      <div className={`set-tabs${level ? ' level' : ''}`}>
        {TABS.map((t) => <Fade key={t.id} as="div" axis="y" on={tab === t.id}>{panel(t.id)}</Fade>)}
      </div>
    </Menu>
    <FromReadings />
  </>);
}
