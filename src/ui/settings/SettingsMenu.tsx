import { useShell } from '../shell/store.ts';
import { Icon } from '../shell/icons.tsx';
import { SettingsSheet } from './SettingsSheet.tsx';
import { barControl } from '../shell/features.ts';
import { opener } from '../surface/opener.ts';
import { RecordStop } from '../capture/RecordIndicator.tsx';

const gear = barControl('settings');

/** The presenter pill's gear. It opens the same Settings sheet as the rest of the app (SettingsSheet), standing above the pill. */
export function SettingsMenu() {
  const open = useShell((s) => s.sheet === 'settings');
  return (
    <div className="dk-settings">
      <RecordStop />
      <button type="button" className="ib" {...opener('settings', open)} aria-label={gear.word} title={gear.tip ?? undefined} onClick={() => useShell.getState().toggle('settings')}><Icon n={gear.icon!} /></button>
      <SettingsSheet place="bar" />
    </div>
  );
}
