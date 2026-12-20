// Settings > Flow arrows and Settings > Labels (owner, 1 Dec 2026, "2a", then the flow arrows at 3:28 PM;
// docs/approved/show-menu.md): how many labels the figure carries, the organ names and the pressures beside the vessel names.
// Set once, so they left the figure's Show menu for Settings. Same owners as before: the label level in the shell's figure, the two switches in the scene's blood store,
// both written through figure-switch.ts, so a link, a talk and a bug packet read them exactly as before.
import { UI } from '../strings.generated.ts';
import { lcFirst } from '../../engine/hales/portal/lc-first.js';
import { useShell } from '../shell/store.ts';
import { useBlood } from '../../scene/blood/options.ts';
import { setFigureSwitch, flowOf, setFlow, type FlowArrows } from '../shell/figure-switch.ts';
import { MenuGroup, MenuToggle } from '../shell/Menu.tsx';
import { Control } from '../surface/Button.tsx';

export const LABELS_TITLE = 'Labels';
export const FLOW_TITLE = 'Flow arrows';
const FLOW_ID: Record<string, FlowArrows> = { Off: 'off', 'Main routes': 'main', 'All vessels': 'all' };

/** Settings > Flow arrows (owner, 1 Dec 2026, 3:28 PM ET: "just keep main routes as default, and move the selection to settings"): Off / Main routes / All vessels. */
export function FlowGroup() {
  const at = useBlood((s) => flowOf(s));
  const rows = UI.menus.flow;
  const note = rows.map((r) => ('hint' in r ? r.hint : undefined)).find(Boolean);
  return (
    <MenuGroup title={FLOW_TITLE}>
      <div className="seg full menu-seg fig-flow" role="group" aria-label={FLOW_TITLE}>
        {rows.map((r) => <Control key={r.label} type="button" aria-pressed={at === FLOW_ID[r.label]} onClick={() => setFlow(FLOW_ID[r.label]!)}>{r.label}</Control>)}
      </div>
      {note ? <small className="fs-hint">{note}</small> : null}
    </MenuGroup>
  );
}
const SWITCH: Record<string, { key: 'labels' | 'chips'; icon: string }> = { 'Organ names': { key: 'labels', icon: 'letters' }, Pressures: { key: 'chips', icon: 'tag' } };

function LabelSwitch({ label, hint }: { label: string; hint?: string }) {
  const { key, icon } = SWITCH[label];
  const on = useBlood((s) => s[key]);
  return <MenuToggle checked={on} icon={icon} label={label} sub={hint} onChange={(v) => { setFigureSwitch(key, v); }} />;
}

export function LabelsGroup() {
  const level = useShell((s) => s.figure.labelLevel);
  const rows = UI.menus.labels;
  const seg = rows.filter((r) => !(r.label in SWITCH)), sw = rows.filter((r) => r.label in SWITCH);
  const keyNote = seg.map((r) => ('hint' in r ? r.hint : undefined)).find(Boolean);
  return (
    <MenuGroup title={LABELS_TITLE}>
      <div className="seg full menu-seg fig-labels" role="group" aria-label="Labels on the figure">
        {seg.map((r) => {
          const v = r.label.toLowerCase() as 'key' | 'all' | 'none';
          return <Control key={r.label} type="button" aria-pressed={level === v} onClick={() => useShell.getState().setFigure({ labelLevel: v })}>{r.label}</Control>;
        })}
      </div>
      {keyNote ? <small className="fs-hint">Key: {lcFirst(keyNote)}</small> : null}
      {sw.map((r) => <LabelSwitch key={r.label} label={r.label} hint={'hint' in r ? r.hint : undefined} />)}
    </MenuGroup>
  );
}
