import { UI } from '../strings.generated.ts';
import { useShell } from './store.ts';
import { useBlood } from '../../scene/blood/options.ts';
import { Menu, menuDomId } from '../surface/Menu.tsx';
import { Icon } from './icons.tsx';
import { tb } from './TopBar.tsx';
import { I } from './icons.tsx';
import { refitFigure } from './view-actions.ts';
import { runFeature } from './features.ts';
import { figureRowsOwner } from './room.ts';
import { useUi } from '../ui-store.ts';
import { setFigureSwitch, setStainPick, stainOfFigure, STAIN_ID } from './figure-switch.ts';
import { showRows, ROW_LABEL, type ShowRowId } from './show-rows.ts';
import type { ViewId } from './views.ts';

// One Show menu in every view (owner, 1 Dec 2026, "1B 2a 3a 4a 5a"; docs/approved/show-menu.md). What it holds in a view is show-rows.ts's one table: the collateral routes in Anatomy and Circuit,
// the lobule's overlays in the Lobule, nothing in the Sinusoid. The flow arrows and the labels are set once in Settings (settings/LabelsGroup.tsx), and a row at the foot says so (owner, 2 Dec 2026).
// The lobule's stain is one pick under the switches, Gross, H&E, Trichrome or Reticulin, only where the stain pill is not up (show-rows.ts; owner, 2 Dec 2026: "yes").
const ICON: Record<string, string> = { collaterals: 'route', zones: 'zones', lymph: 'lymph', bile: 'bile' };
export const STAIN_TITLE = 'Stain';

/** The lobule's stain: one pick of four, the hint of the one picked below it (as Settings > Flow arrows). */
function StainRow() {
  const at = useShell((s) => stainOfFigure(s.figure));
  const rows = UI.menus.stain, hint = rows.find((r) => STAIN_ID[r.label] === at)?.hint;
  return (
    <>
      <div className="sh-title">{STAIN_TITLE}</div>
      <div className="seg full menu-seg fig-stain" role="group" aria-label={STAIN_TITLE}>
        {rows.map((r) => <button key={r.label} type="button" aria-pressed={at === STAIN_ID[r.label]} onClick={() => setStainPick(STAIN_ID[r.label]!)}>{r.label}</button>)}
      </div>
      {hint ? <small className="fs-hint">{hint}</small> : null}
    </>
  );
}

const BLOOD_KEYS = new Set(['collaterals']);
const hintOf = (r: object): string | undefined => ('hint' in r ? (r as { hint: string }).hint : undefined);

/** A switch row; the collateral routes live in the scene's own store (src/scene/blood), a lobule overlay in the shell. The row's id is the stored switch's key. */
function Switch({ id }: { id: Exclude<ShowRowId, 'stain'> }) {
  const label = ROW_LABEL[id], hint = hintOf([...UI.menus.blood, ...UI.menus.lobule].find((r) => r.label === label) ?? {});
  const blood = BLOOD_KEYS.has(id);
  const on = useShell((s) => (blood ? false : (s.figure[id as 'zones'] as boolean)));
  const bloodOn = useBlood((s) => (blood ? (s[id as 'collaterals'] as boolean) : false));
  const checked = blood ? bloodOn : on;
  const flip = () => { setFigureSwitch(id, !checked); };
  return (
    <button type="button" role="switch" className="sh-row" aria-checked={checked} onClick={() => flip()}>
      <Icon n={ICON[id] ?? 'info'} /><span className="sh-t">{label}</span><span className="sh-sw" aria-hidden="true" />{hint && <span className="sh-d">{hint}</span>}
    </button>
  );
}

/** The foot of the menu: what is set once lives in Settings, and this row goes there (owner, 2 Dec 2026, "3 sure"). */
function SettingsPointer() {
  const [row] = UI.menus.showMore;
  return (
    <>
      <div className="sh-sep" />
      <button type="button" className="sh-row" onClick={() => useShell.getState().open('settings')}>
        <Icon n="gear" /><span className="sh-t">{row.label}</span><I n="chev-right" className="chev" /><span className="sh-d">{row.hint}</span>
      </button>
    </>
  );
}

/** The rows of the Show menu for a view, from show-rows.ts: the switches, then the stain where the pill is not up, then the pointer to Settings. Nothing for a view with no rows. */
export function FigureRows({ view }: { view: ViewId }) {
  const rows = showRows(view, useUi((s) => s.vp.h));
  if (!rows.length) return null;
  return (
    <div>
      {rows.map((r) => (r === 'stain' ? <StainRow key={r} /> : <Switch key={r} id={r} />))}
      <SettingsPointer />
    </div>
  );
}

/** The Show menu: a menu under its button on a laptop (the one menu shell). The button stays a child of its bar, where the 2D stylesheet addresses it (#btnBlood). */
export function FigureMenu() {
  const t = tb('btnBlood');
  const view = useShell((s) => s.view);
  const none = !showRows(view, useUi((s) => s.vp.h)).length;
  // With the bottom bar (a phone, an upright iPad) the Figure tab opens the foot sheet (LayersSheet), which holds these same rows. This top-bar copy is hidden there (2D: `.app.thumb #btnBlood
  // { display: none }`), and must not also open its own popover on `sheet === 'layers'`: both showed at once, two panels over each other (iPhone, 19 Nov 2026).
  const bottom = figureRowsOwner(useUi((s) => s.device)) === 'sheet';
  const open = useShell((s) => s.sheet === 'blood');
  const label = t.label ?? t.text ?? 'Show';
  if (bottom) return <button type="button" className="chip-btn" id="btnBlood" hidden data-opens="blood" aria-haspopup="menu" aria-expanded="false" tabIndex={-1} title={t.title ?? undefined}><I n="layers" /><span>{label}</span><I n="chev-down" className="chev" /></button>;
  return (
    <>
      <button type="button" className="chip-btn" id="btnBlood" data-opens="blood" aria-haspopup="menu" aria-expanded={open} aria-controls={menuDomId('blood')}
        title={t.title ?? undefined} onClick={() => useShell.getState().toggle('blood')}>
        <I n="layers" /><span>{label}</span><I n="chev-down" className="chev" />
      </button>
      {/* (a view with no rows, the Sinusoid, has no menu: its button is hidden by the stylesheet, `#app.sin-focus #btnBlood`) */}
      {none ? null : <Menu id="blood" label={t.title ?? label} title={label} width="m"><FigureRows view={view} /></Menu>}
    </>
  );
}

/** The thumb bar's Figure tab: a sheet from the foot (the one menu shell, its head titled Figure) with Fit to screen, Turn upright (circuit only), then the Show rows for the view.
 *  2D: openLayersMenu. */
export function LayersSheet() {
  const view = useShell((s) => s.view);
  const h = useUi((s) => s.vp.h);
  const [fit, turn] = UI.menus.layersPhone;
  const title = UI.menus.thumbTabs.find((x) => x.id === 'layers')?.label ?? 'Figure';
  return (
    <Menu id="layers" label={title} title={title} width="m">
      <button type="button" className="sh-row" onClick={() => { useShell.getState().close(); refitFigure(); }}><Icon n="fit" /><span className="sh-t">{fit.label}</span></button>
      {view === 'circuit' && <button type="button" className="sh-row" onClick={() => { useShell.getState().close(); runFeature('rotate', turn.label); }}><Icon n="rotate" /><span className="sh-t">{turn.label}</span></button>}
      {showRows(view, h).length ? <div className="sh-sep" /> : null}
      <FigureRows view={view} />
    </Menu>
  );
}
