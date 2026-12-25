// Figure presets in Settings (review R6): Basic, Balanced and Rich as one raised three-part control, and a row that opens the page of individual switches. The preset is
// read back from the nine switches (state/figure-presets.ts), so it follows any change made there.
import { useSettings, ownSettings } from '../../state/settings.ts';
import { PRESET_IDS, presetOf, presetValues, type PresetId } from '../../state/figure-presets.ts';
import { MenuItem } from '../shell/Menu.tsx';
import { FIGURE_TITLE, MORE_ROW, PRESET_LABEL, PRESET_LINE } from './preset-rows.ts';
import { Control } from '../surface/Button.tsx';
import './figure-presets.css';

/** The preset the figure switches stand at now (null: a mix of the owner's own). */
export function useFigurePreset(): PresetId | null {
  // (the person's own values: while the lite figure stands the live ones read off, and the control still shows the preset they chose)
  return useSettings((s) => presetOf(ownSettings(s)));
}

export function FigurePresets({ onMore }: { onMore(): void }) {
  const at = useFigurePreset();
  return (
    <>
      <div className="seg full menu-seg fig-presets" role="group" aria-label={FIGURE_TITLE}>
        {PRESET_IDS.map((id) => (
          <Control key={id} type="button" title={PRESET_LINE[id]} aria-pressed={at === id} onClick={() => useSettings.getState().setMany(presetValues(id))}>{PRESET_LABEL[id]}</Control>
        ))}
      </div>
      <MenuItem icon="sliders" label={MORE_ROW.label} onClick={onMore} opens />
    </>
  );
}
