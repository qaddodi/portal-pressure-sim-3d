import { UI } from '../strings.generated.ts';
import { openSettingsAt } from '../settings/open-tab.ts';
import { ZOOM_SINUSOID } from './words.ts';
import { useShell } from './store.ts';
import { useBlood } from '../../scene/blood/options.ts';
import { Menu } from '../surface/Menu.tsx';
import { refitFigure } from './view-actions.ts';
import { runFeature, barControl } from './features.ts';
import { zoomPillUp } from './room.ts';
import { useLayout } from '../layout/layout-class.ts';
import { Row } from '../surface/Row.tsx';
import { Seg } from '../surface/Seg.tsx';
import { useUi } from '../ui-store.ts';
import { setFigureSwitch, setStainPick, stainOfFigure, STAIN_ID, setUnitPick } from './figure-switch.ts';
import { showRows, ROW_LABEL, UNIT_ID, type ShowRowId } from './show-rows.ts';
import type { ViewId } from './views.ts';
import { Control } from '../surface/Button.tsx';

// One Show menu in every view (owner, 1 Dec 2026, "1B 2a 3a 4a 5a"; docs/approved/show-menu.md). What it holds in a view is show-rows.ts's one table: the collateral routes in Anatomy and Circuit,
// the lobule's overlays in the Lobule, nothing in the Sinusoid. The flow arrows and the labels are set once in Settings (settings/LabelsGroup.tsx), and a row at the foot says so (owner, 2 Dec 2026).
// The lobule's stain is one pick under the switches, Gross, H&E, Trichrome or Reticulin, only where the stain pill is not up (show-rows.ts; owner, 2 Dec 2026: "yes").
const ICON: Record<string, string> = { collaterals: 'route', zones: 'zones', lymph: 'lymph', bile: 'drop' };
export const STAIN_TITLE = 'Stain';

/** The lobule's stain: one pick of four, the hint of the one picked below it (as Settings > Flow arrows). */
function StainRow() {
  const at = useShell((s) => stainOfFigure(s.figure));
  const rows = UI.menus.stain, hint = rows.find((r) => STAIN_ID[r.label] === at)?.hint;
  return (
    <>
      <div className="sh-title">{STAIN_TITLE}</div>
      <div className="seg full menu-seg fig-stain" role="group" aria-label={STAIN_TITLE}>
        {rows.map((r) => <Control key={r.label} type="button" aria-pressed={at === STAIN_ID[r.label]} onClick={() => setStainPick(STAIN_ID[r.label]!)}>{r.label}</Control>)}
      </div>
      {hint ? <small className="fs-hint">{hint}</small> : null}
    </>
  );
}

/** The way the lobule is drawn: one pick (Classic, Portal, Acinus), the hint of the one picked below it, as the stain's row (Mohammad, 8 Dec 2026, the lobule-definitions mocks, option A). */
function UnitRow() {
  const at = useShell((s) => s.figure.unit), title = ROW_LABEL.unit, rows = UI.menus.unit, hint = rows.find((r) => UNIT_ID[r.label] === at)?.hint;
  return (
    <>
      <div className="sh-title">{title}</div>
      <Seg className="menu-seg fig-unit" label={title} options={rows.map((r) => ({ value: UNIT_ID[r.label]!, label: r.label }))} value={at} onChange={setUnitPick} />
      {hint ? <small className="fs-hint">{hint}</small> : null}
    </>
  );
}

const BLOOD_KEYS = new Set(['collaterals']);
const hintOf = (r: object): string | undefined => ('hint' in r ? (r as { hint: string }).hint : undefined);

/** A switch row; the collateral routes live in the scene's own store (src/scene/blood), a lobule overlay in the shell. The row's id is the stored switch's key. */
function Switch({ id }: { id: Exclude<ShowRowId, 'stain' | 'unit'> }) {
  const label = ROW_LABEL[id], hint = hintOf([...UI.menus.blood, ...UI.menus.lobule].find((r) => r.label === label) ?? {});
  const blood = BLOOD_KEYS.has(id);
  const on = useShell((s) => (blood ? false : (s.figure[id as 'zones'] as boolean)));
  const bloodOn = useBlood((s) => (blood ? (s[id as 'collaterals'] as boolean) : false));
  const checked = blood ? bloodOn : on;
  const flip = () => { setFigureSwitch(id, !checked); };
  return (
    <Row lead={ICON[id] ?? 'info'} name={label} line={hint} end={{ kind: 'switch', on: checked }} onClick={() => flip()} />
  );
}

/** The foot of the menu: what is set once lives in Settings, and this row goes there (owner, 2 Dec 2026, "3 sure"). */
function SettingsPointer() {
  const [row] = UI.menus.showMore;
  return (
    <>
      <div className="sh-sep" />
      <Row lead="gear" name={row.label} line={row.hint} end={{ kind: 'chevron' }} onClick={() => openSettingsAt('figure')} />
    </>
  );
}

/** The rows of the Show menu for a view, from show-rows.ts: the switches, then the stain where the pill is not up, then the pointer to Settings. Nothing for a view with no rows. */
export function ShowRows({ view }: { view: ViewId }) {
  const rows = showRows(view, useUi((s) => s.vp.h));
  if (!rows.length) return null;
  return (
    <div>
      {rows.map((r) => (r === 'stain' ? <StainRow key={r} /> : r === 'unit' ? <UnitRow key={r} /> : <Switch key={r} id={r} />))}
      <SettingsPointer />
    </div>
  );
}

/** The Show menu: the one menu behind every Show button and tab (owner, 2 Dec 2026: "Show everywhere"). It stands under its button on a laptop and rises from the foot
 *  on a phone, which the menu shell decides (surface/mode.ts), so there is one Menu, `show`, and the opener is whichever Show control is on the screen (the bar table,
 *  features.ts). Where the zoom pill is not up (the thumb dock) it opens with Fit to screen and, in the Circuit, Turn upright (the zoom pill's own buttons); then the view's rows.
 *  A view with nothing to hold (the Sinusoid on a screen with the zoom pill) has no menu. */
export function ShowMenu() {
  const view = useShell((s) => s.view);
  const h = useUi((s) => s.vp.h);
  const own = !zoomPillUp(useLayout());
  const rows = showRows(view, h);
  const [fit, turn] = UI.menus.layersPhone;
  const word = barControl('show').word;
  if (!rows.length && !own) return null;
  return (
    <Menu id="show" label={barControl('show').tip ?? word} title={word} width="m">
      {own && <Row lead="fit" name={view === 'sinusoid' ? ZOOM_SINUSOID.label : fit.label} onClick={() => { useShell.getState().close(); refitFigure(); }} />}
      {own && view === 'circuit' && <Row lead="rotate" name={turn.label} onClick={() => { useShell.getState().close(); runFeature('rotate', turn.label); }} />}
      {own && rows.length ? <div className="sh-sep" /> : null}
      <ShowRows view={view} />
    </Menu>
  );
}
