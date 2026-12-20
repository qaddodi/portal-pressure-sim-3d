// The top bar, on the 2D app's own markup and class names (index.html #topbar): the patient pill (.tb-id), the figure's pill (.stage-bar.top > .sb-right: Layers, Blood and the colour key) and the actions pill
// (.top-right: Treat, Tests, History, Settings, Search). Its stylesheet is the 2D app's (src/ui/styles); nothing here styles it.
import { UI } from '../strings.generated.ts';
import { Fragment, useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react';
import { useShell, LENS_IDS } from './store.ts';
import { useLens } from '../../scene/lenses/store.ts';
import { lensPickable, shownLens } from '../../scene/lenses/in-view.ts';
import { Menu } from '../surface/Menu.tsx';
import { opener, OPENER_POPUP } from '../surface/kinds.ts';
import { useTests, askTestsFocus } from '../tests/store.ts';
import { useTreat } from '../treat/store.ts';
import { I, Icon } from './icons.tsx';
import { useUpdate } from '../../pwa/update-state.ts';
import { VIEWS, pillViews, tapView, type ViewId } from './views.ts';
import { playFold, snapOf, stopFold, type Snap } from './pill-fold.ts';
import { runFeature, barControls, barControl, type BarControl } from './features.ts';
import { useLayout } from '../layout/layout-class.ts';
import { notYet } from './words.ts';
import { goToView, refitFigure } from './view-actions.ts';
import { LensMenu } from './LensMenu.tsx';
import { keyLabel } from './platform.ts';
import { LensKey } from './LensKey.tsx';
import { useBarFit } from './use-bar-fit.ts';
import { COMPACT } from './scenario-names.ts';
import { pillShort } from './pill-name.ts';
import { yoursName } from '../readings/yours.ts';
import { historyName } from '../histories/meta.ts';
import { startTopbarMotion } from './topbar-motion.ts';
import { useTalkOn } from '../../state/deck.ts';
import { fadeAttrs } from '../fade.tsx';
import { useMark } from './marks.ts';
import { useUi } from '../ui-store.ts';
import { STAIN_ID, setStainPick, stainOfFigure, DROPS, DROP_PATH, DROP_GLOSS, type StainPick } from './figure-switch.ts';
import { stainPillOn } from './room.ts';
import { useStainWait } from '../../scene/lobule/stain-wait.ts';
import { isCustomCase } from '../action/case-name.ts';
import { currentParams, useParamsTick } from '../action/params.ts';
import { RecordStop } from '../capture/RecordIndicator.tsx';
import { reduced } from '../a11y/motion.ts';
import { Control } from '../surface/Button.tsx';

interface Tb { id: string; label: string | null; title: string | null; text: string | null }
export const tb = (id: string): Tb => UI.topbar.find((t) => t.id === id) as unknown as Tb;
const labelOf = (id: string) => tb(id).label ?? tb(id).text ?? id;

/** The view switch (Circuit, Anatomy, Lobule, Sinusoid): 2D's #viewSeg. A second tap on the active view refits it. It always shows every view (views.ts: pillViews), and the buttons ease in and out as the view changes (pill-fold.ts). */
export function ViewPills() {
  const view = useShell((s) => s.view);
  const ready = useShell((s) => s.ready);
  const seg = useRef<HTMLDivElement>(null);
  const last = useRef<{ view: ViewId; snap: Snap } | null>(null);
  // after every commit the pill's layout is kept; a change of the view plays the fold from the layout kept to the one now (nothing is drawn per frame)
  useLayoutEffect(() => {
    const el = seg.current, box = el?.parentElement;
    if (!el || !box || !box.offsetWidth) return;
    const was = last.current;
    if (was && was.view !== view && !reduced()) playFold(el, box, was.snap, VIEWS.map((v) => v.id));
    last.current = { view, snap: snapOf(el, box) };
  }, [view]);
  useLayoutEffect(() => {
    const el = seg.current, box = el?.parentElement;
    if (!el || !box) return;
    const keep = () => { if (box.offsetWidth) last.current = { view: useShell.getState().view, snap: snapOf(el, box) }; };
    window.addEventListener('resize', keep);
    return () => { window.removeEventListener('resize', keep); stopFold(el); };
  }, []);
  // (app-08-cards.css: the bar steps its legend aside for the Sinusoid's tab; a mark on the bar, never :has() on it)
  useMark(seg, '.topbar', 'sin-pill', pillViews().includes('sinusoid'));
  return (
    <div className="seg" id="viewSeg" role="group" aria-label="View" data-view-pills ref={seg}>
      {VIEWS.map((v) => {
        const hidden = !pillViews().includes(v.id);
        return (
          <Control key={v.id} type="button" data-view={v.id} aria-pressed={view === v.id} {...fadeAttrs(!hidden)}
            data-pending={!ready[v.id] || undefined} title={UI.views.find((x) => x.id === v.id)?.label} onClick={() => tapPill(v.id, view)}>{v.label}</Control>
        );
      })}
    </div>
  );
}
function tapPill(id: ViewId, cur: ViewId) {
  const t = tapView(id, cur);
  if (t.type === 'refit') refitFigure(); else goToView(t.view);
}

/** The lens button: the colour key and a chevron (2D's #btnLayers). The lens menu (the one menu shell) opens from it; the button stays in the bar, where the 2D stylesheet addresses it.
 *  A real button (UI production audit W7, 2 Dec): it was a div that wore `role="button"` and answered Enter and Space by hand. */
function LensButton({ c }: { c: BarControl }) {
  const view = useShell((s) => s.view);
  // (the name and the key are the lens the view DRAWS: lenses/in-view.ts shownLens, never one it cannot show)
  const lens = shownLens(view, useLens((s) => s.lens));
  const pickable = lensPickable(view, LENS_IDS);
  const open = useShell((s) => s.sheet === 'lens');
  const name = UI.lenses.find((l) => l.id === lens)?.name ?? '';
  // a view with one lens shows it as a plain label: no chevron, no hover, nothing to press (07-interactions I-21, Mohammad's ruling: "a control that does nothing should not look live")
  if (!pickable) return <div className="lens-btn" id="btnLayers" data-plain=""><span className="lens-name" id="colorModeLabel">{name}</span><LensKey /></div>;
  return (
    <>
      <Control className="lens-btn" id="btnLayers" {...opener('lens', open)} title={c.tip ?? undefined} onClick={() => useShell.getState().toggle('lens')}>
        <span className="lens-name" id="colorModeLabel">{name}</span>
        <LensKey />
        <I n={c.icon!} className="chev" />
      </Control>
      <Menu id="lens" label={c.word} title={c.word} cls="layers-pop" width="m" align="end">
        <LensMenu />
      </Menu>
    </>
  );
}

/** The Show button: the one menu behind it is ShowMenu (shell/ShowMenu.tsx), mounted with the sheets. A view with no rows (the Sinusoid) hides it (`#app.sin-focus #btnBlood`). */
function ShowButton({ c }: { c: BarControl }) {
  const open = useShell((s) => s.sheet === 'show');
  return (
    <Control className="chip-btn" id="btnBlood" {...opener('show', open)} title={c.tip ?? undefined} onClick={() => useShell.getState().toggle('show')}>
      <I n={c.icon!} /><span>{c.word}</span><I n="chev-down" className="chev" />
    </Control>
  );
}

/** Treat and Tests: a word and its icon, the panel behind them opened by its feature. */
function Act({ c, id, className = '' }: { c: BarControl; id: string; className?: string }) {
  // (Tests says whether its card is open, and a press from the keyboard or a screen reader moves focus into the card, tests/store.ts: 12 Dec 2026 outside review M2)
  const testsOpen = useTests((s) => s.open), isTests = c.id === 'tests';
  const treatOpen = useTreat((s) => s.open), isTreat = c.id === 'treat';
  const press = (e: MouseEvent<HTMLButtonElement>) => { if (isTests && !testsOpen && e.detail === 0) askTestsFocus(); runFeature(c.feature!, c.word); };
  return (
    <Control
      type="button" className={`${className} tb-act`.trim()} id={id} aria-label={c.word} title={c.tip ?? undefined}
      {...(isTests ? opener('tests', testsOpen) : isTreat ? opener('treat', treatOpen) : { 'aria-haspopup': OPENER_POPUP })} onClick={press}
    >
      <I n={c.icon!} /><span>{c.word}</span>
    </Control>
  );
}

/** The stylesheets' hooks (the 2D markup's ids) and each bar control's own work. The word, the icon and where it stands are the table's (features.ts), never typed here. */
function TopControl({ c }: { c: BarControl }) {
  const sheet = useShell((s) => s.sheet);
  const settingsNewer = useUpdate((u) => u.commit) !== null;   // (a newer build is out: the gear turns accent, nothing added)
  switch (c.id) {
    case 'show': return <ShowButton c={c} />;
    case 'lens': return <LensButton c={c} />;
    case 'treat': return <Act c={c} id="btnTreat" />;
    case 'tests': return <Act c={c} id="tabInstruments" className="measure-launch" />;
    case 'settings':
      return (
        <Control className={settingsNewer ? 'ib upd-ready' : 'ib'} id="btnSettings" {...opener('settings', sheet === 'settings')}
          aria-label={c.word} title={c.tip ?? undefined} onClick={() => useShell.getState().toggle('settings')}><I n={c.icon!} /></Control>
      );
    case 'search':
      return (
        <Control className="pal-btn" id="btnPalette" {...opener('search', sheet === 'search')} aria-label={c.word} title={c.tip ?? undefined} onClick={() => useShell.getState().toggle('search')}>
          <I n={c.icon!} /><span className="pal-l">{c.word}</span><kbd>{keyLabel('Ctrl/⌘ K')}</kbd>
        </Control>
      );
    default: return null;
  }
}

/** The top bar as index.html has it. A phone or an upright iPad (the 2D "thumb" layout) keeps the patient and the colour key here, the rest in the dock's tab row. */
export function TopBar() {
  const mode = useTalkOn() ? 'deck' : 'free';
  const sheet = useShell((s) => s.sheet);
  const layout = useLayout();
  const view = useShell((s) => s.view);
  const patientId = useShell((s) => s.patientId);
  useParamsTick((s) => s.tick);   // (the name follows the settings: a disease put on the case renames it)
  const patient = isCustomCase(patientId, currentParams()) ? 'Custom' : (UI.presets.find((p) => p.id === patientId)?.label ?? yoursName(patientId)) || historyName(patientId);
  const menu = tb('btnMenu');
  const barRef = useBarFit([patient, patientId, view, mode]);
  // a button that comes or goes, a longer name, a new fit step: the bar glides to it (2D topbar-motion.js)
  useEffect(() => startTopbarMotion(), []);
  const short = pillShort(patient, patientId);
  // (what stands in the top bar on this screen, and in which of its two pills: the table's, features.ts barControls)
  const zone = (z: 'figure' | 'actions') => barControls('top', layout).filter((c) => c.at.top?.zone === z);
  return (
    <header ref={barRef} className="topbar float-ui stage-blocker" id="topbar" data-hidden={mode === 'deck' || undefined} aria-label="Top bar">
      <div className="float-pill tb-id">
        <span className="tb-face" data-glass aria-hidden="true" />
        <Control className="menu-btn" id="btnMenu" {...opener('menu', sheet === 'menu')} title={menu.title ?? undefined} onClick={() => useShell.getState().toggle('menu')}>
          <I n="menu" className="tb-menu-ic" />
          <i className="brand-mark" aria-hidden="true" />
          <span className="scenario-v" id="scenarioName"><span className="sn-l">{patient}</span><span className="sn-s">{short}</span><span className="sn-c">{COMPACT[short] ?? short}</span></span>
          {/* (the name is the words on the button first, then what it does: "Healthy, Menu: presentations, patients and histories". WCAG 2.5.3: the visible words are in it, so voice control that says
              them finds it; the name follows the form shown, the other two are display: none) */}
          {menu.label && <span className="sr-only">, {menu.label}</span>}
          <I n="chev-down" className="chev" />
        </Control>
      </div>
      <div className="stage-bar top" id="stageTop">
        <div className="sb-left" />
        <div className="sb-right has-face">
          <span className="tb-face" data-glass aria-hidden="true" />
          {zone('figure').map((c) => <TopControl key={c.id} c={c} />)}
        </div>
      </div>
      <div className="top-right float-pill stage-blocker" data-glass>
        {zone('actions').map((c) => (
          <Fragment key={c.id}>
            {/* (the recorder's stop and its rule stand before the gear, where the actions end) */}
            {c.id === 'settings' ? <><span className="tb-sep" aria-hidden="true" /><RecordStop /></> : null}
            <TopControl c={c} />
          </Fragment>
        ))}
      </div>
    </header>
  );
}
export { notYet };

// ---- The stain pill (owner, 2 Dec 2026: "a stain switcher above the pill for anatomy, lobule, sinusoid ... looks like a pill and has the 4 choices"; he picked mock A, a tissue tile and the
// word, docs/approved/stain-pill.md). It IS a second view pill: a `.nb-views` with its own face (.vp-face) and a `.seg` (#stainSeg), so it wears the view pill's rules and nothing of its own:
// the shared glass blur (glass.css lists .nb-views > .vp-face), the gliding selection (seg-glide.copied.ts finds every .seg), the dock's look (app-10-thumb-dock.css, which names both ids), and
// stepping aside for a sheet, a case bar or a talk. It stands 8 px above the view pill. It appears once the camera has ARRIVED at the lobule (store `landed`, view-actions.ts watchLanding),
// not during the flight, not on the Sinusoid, and eases in (fade.tsx on its face and its choices, shell.css);
// never on a screen under 500 px high (room.ts STAIN_PILL_MIN_H; there the pick stays in Show > Stain).
// It sets the same pick as Show > Stain (figure-switch.ts setStainPick), so the two never disagree. (One file with the view pill: the boot entry's file ceiling.)
/** A stain's drop (figure-switch.ts DROPS): a wash from the light colour to the deep one, a highlight, a hairline edge, and for reticulin its net of fibres. Gross is the empty drop.
 *  Decoration: the word beside it says it. The gradient ids are per stain, so one pill is the only place they live. */
export function StainTile({ kind, wait }: { kind: StainPick; /** room for the wait ring (the stain pill's; it shows while its button says data-wait) */ wait?: boolean }) {
  const d = DROPS[kind];
  return (
    <span className="ns-drop" aria-hidden="true">
      {wait && <span className="ns-wait"><i /></span>}
      <svg viewBox="0 0 100 100" focusable="false">
        <defs>
          <linearGradient id={`ns-wash-${kind}`} x1=".4" y1="0" x2=".6" y2="1"><stop offset="0" stopColor={d.from} /><stop offset="1" stopColor={d.to} /></linearGradient>
          <clipPath id={`ns-clip-${kind}`}><path d={DROP_PATH} /></clipPath>
        </defs>
        {d.empty
          ? <path d={DROP_PATH} fill={d.from} fillOpacity=".35" stroke={d.edge} strokeOpacity=".85" strokeWidth="6" strokeLinejoin="round" />
          : <path d={DROP_PATH} fill={`url(#ns-wash-${kind})`} />}
        {d.fibres && (
          <g clipPath={`url(#ns-clip-${kind})`} fill="none" stroke={d.edge} strokeOpacity=".92" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {d.fibres.map((f) => <polyline key={f} points={f} />)}
          </g>
        )}
        <path d={DROP_GLOSS} fill="none" stroke="#fff" strokeOpacity={d.empty ? '.67' : '.75'} strokeWidth="6" strokeLinecap="round" />
        {!d.empty && <path d={DROP_PATH} fill="none" stroke={d.edge} strokeOpacity=".28" strokeWidth="2.5" strokeLinejoin="round" />}
      </svg>
    </span>
  );
}

export function StainPill() {
  const landed = useShell((s) => s.landed), h = useUi((s) => s.vp.h);
  const at = useShell((s) => stainOfFigure(s.figure));
  // (the chosen stain the figure is still getting ready: its drop wears the app's wait ring until the figure starts to change, stain-wait.ts; never the other three)
  const waiting = useStainWait((s) => s.waiting);
  // (the face and the choices fade, not the box: a faded whole loses its glass's blur for the fade; as the view pill's parts do, chrome-3d.css)
  const fade = fadeAttrs(stainPillOn(landed, h));
  return (
    <div className="nb-views nb-stain" id="nbStain" data-off={fade['data-fade'] === 'off' || undefined}>
      <span className="vp-face" data-glass aria-hidden="true" {...fade} />
      <div className="seg" id="stainSeg" role="group" aria-label={UI.menus.stain[0]!.section} data-stain-pills {...fade}>
        {UI.menus.stain.map((r) => {
          const id = STAIN_ID[r.label]!;
          const wait = at === id && waiting === id;
          return (
            <Control key={id} type="button" data-stain={id} aria-pressed={at === id} aria-busy={wait || undefined} data-wait={wait ? '' : undefined} title={r.hint} onClick={() => setStainPick(id)}>
              <StainTile kind={id} wait />{r.label}
            </Control>
          );
        })}
      </div>
    </div>
  );
}
