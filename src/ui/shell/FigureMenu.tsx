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
import { setFigureSwitch, flowOf, setFlow, type FlowArrows } from './figure-switch.ts';

// One Show menu in every view (owner, 1 Dec 2026, "1B 2a 3a 4a 5a"; docs/approved/show-menu.md): the flow arrows as one three-way choice, the collateral routes in Anatomy and Circuit,
// the lobule's overlays in Lobule and Sinusoid. The labels (detail, organ names, pressures) are set once in Settings > Labels (settings/LabelsGroup.tsx). The switches keep their owners (figure-switch.ts).
const ICON: Record<string, string> = { 'Collateral routes': 'route', 'Zones 1 to 3': 'zones', Lymph: 'lymph', Bile: 'bile', 'Collagen stain (trichrome)': 'zones' };
const KEY: Record<string, string> = { 'Collateral routes': 'collaterals', 'Zones 1 to 3': 'zones', Lymph: 'lymph', Bile: 'bile', 'Collagen stain (trichrome)': 'trichrome' };

const BLOOD_KEYS = new Set(['chevrons', 'keyChevrons', 'chips', 'collaterals', 'labels']);
type Row = { label: string; hint?: string };
const hintOf = (r: object): string | undefined => ('hint' in r ? (r as { hint: string }).hint : undefined);

/** A switch row; a flow or label switch lives in the scene's own store (src/scene/blood), a lobule overlay in the shell. */
function Switch({ label, hint }: Row) {
  const k = KEY[label];
  const blood = BLOOD_KEYS.has(k);
  const on = useShell((s) => (blood ? false : (s.figure[k as 'zones'] as boolean)));
  const bloodOn = useBlood((s) => (blood ? (s[k as 'chevrons'] as boolean) : false));
  const checked = blood ? bloodOn : on;
  const flip = () => { setFigureSwitch(k, !checked); };
  return (
    <button type="button" role="switch" className="sh-row" aria-checked={checked} onClick={flip}>
      <Icon n={ICON[label] ?? 'info'} /><span className="sh-t">{label}</span><span className="sh-sw" aria-hidden="true" />{hint && <span className="sh-d">{hint}</span>}
    </button>
  );
}

const FLOW_ID: Record<string, FlowArrows> = { Off: 'off', 'Main routes': 'main', 'All vessels': 'all' };

function FlowRow() {
  const at = useBlood((s) => flowOf(s));
  const rows = UI.menus.blood.filter((r) => r.section === 'Flow arrows');
  const note = rows.map(hintOf).find(Boolean);
  return (
    <div>
      <div className="sh-title">Flow arrows</div>
      <div className="sh-seg-row" role="group" aria-label="Flow arrows">
        {rows.map((r) => <button key={r.label} type="button" aria-pressed={at === FLOW_ID[r.label]} onClick={() => setFlow(FLOW_ID[r.label])}>{r.label}</button>)}
      </div>
      {note && <small className="fs-hint">{note}</small>}
    </div>
  );
}

/** The rows of the Show menu for a view: the flow arrows everywhere, then the collateral routes (Anatomy, Circuit) or the lobule's overlays (Lobule, Sinusoid). */
export function FigureRows({ lobule }: { lobule: boolean }) {
  const rows: readonly Row[] = lobule ? UI.menus.lobule : UI.menus.blood.filter((r) => r.section !== 'Flow arrows');
  const title = lobule ? UI.menus.lobule[0].section : 'On the figure';
  return (
    <>
      <FlowRow />
      <div>
        <div className="sh-title">{title}</div>
        {rows.map((r) => <Switch key={r.label} label={r.label} hint={hintOf(r)} />)}
      </div>
    </>
  );
}

/** The Show menu: a menu under its button on a laptop (the one menu shell). The button stays a child of its bar, where the 2D stylesheet addresses it (#btnBlood). */
export function FigureMenu() {
  const t = tb('btnBlood');
  const view = useShell((s) => s.view);
  const lobule = view === 'lobule' || view === 'sinusoid';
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
      <Menu id="blood" label={t.title ?? label} title={label} width="m">
        <FigureRows lobule={lobule} />
      </Menu>
    </>
  );
}

/** The thumb bar's Figure tab: a sheet from the foot (the one menu shell, its head titled Figure) with Fit to screen, Turn upright (circuit only), then the Show rows for the view.
 *  2D: openLayersMenu. */
export function LayersSheet() {
  const view = useShell((s) => s.view);
  const lobule = view === 'lobule' || view === 'sinusoid';
  const [fit, turn] = UI.menus.layersPhone;
  const title = UI.menus.thumbTabs.find((x) => x.id === 'layers')?.label ?? 'Figure';
  return (
    <Menu id="layers" label={title} title={title} width="m">
      <button type="button" className="sh-row" onClick={() => { useShell.getState().close(); refitFigure(); }}><Icon n="fit" /><span className="sh-t">{fit.label}</span></button>
      {view === 'circuit' && <button type="button" className="sh-row" onClick={() => { useShell.getState().close(); runFeature('rotate', turn.label); }}><Icon n="rotate" /><span className="sh-t">{turn.label}</span></button>}
      <div className="sh-sep" />
      <FigureRows lobule={lobule} />
    </Menu>
  );
}
