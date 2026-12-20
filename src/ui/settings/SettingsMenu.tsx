import { useShell } from '../shell/store.ts';
import { Icon } from '../shell/icons.tsx';
import { SettingsSheet } from './SettingsSheet.tsx';
import { barControl } from '../shell/features.ts';
import { opener } from '../surface/kinds.ts';
import { RecordStop } from '../capture/RecordIndicator.tsx';
import { Control } from '../surface/Button.tsx';

const gear = barControl('settings');

/** The presenter pill's gear. It opens the same Settings sheet as the rest of the app (SettingsSheet), standing above the pill. `stop`: the recorder's Stop stands in this cell
 *  (the pill draws it as its own cell instead: review 3 Dec P-14). */
export function SettingsMenu({ stop = true }: { stop?: boolean } = {}) {
  const open = useShell((s) => s.sheet === 'settings');
  return (
    <div className="dk-settings">
      {stop ? <RecordStop /> : null}
      <Control className="ib" {...opener('settings', open)} aria-label={gear.word} title={gear.tip ?? undefined}
        onClick={() => useShell.getState().toggle('settings')}><Icon n={gear.icon!} /></Control>
      <SettingsSheet place="bar" />
    </div>
  );
}
