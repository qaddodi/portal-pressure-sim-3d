// Figure presets: Basic, Balanced and Rich, three named settings of the eight figure switches (Blur effect, Figure detail, Sharp while moving and the five Figure depth
// switches; review R6, approved by the owner 25 Nov 2026). A preset is nothing stored: it writes the eight switches in one save, and the sheet reads the preset back by comparing them,
// so a phone that sets one switch under More simply reads "Custom". Pure (no DOM), so tests/figure-presets.test.ts runs it in node.
import { DEPTH_KEYS, FIGURE_DETAIL_DEFAULT, type Settings } from './settings.ts';

export const PRESET_IDS = ['cool', 'balanced', 'rich'] as const;
export type PresetId = (typeof PRESET_IDS)[number];

/** The eight switches a preset sets. Look, Keyboard shortcuts and Diagnostics are not the figure's and a preset leaves them alone. */
export const PRESET_KEYS = ['blur', 'figureDetail', 'sharpMoving', ...DEPTH_KEYS] as const;
export type PresetKey = (typeof PRESET_KEYS)[number];
export type PresetValues = Pick<Settings, PresetKey>;

const SOFT = 0, SHARP = 2;   // (indexes into FIGURE_DETAIL: Soft the 1x floor, Standard the default rung, Sharp the top rung of the screen)

/**
 * Basic: the low-cost end, for a phone, an old laptop or a long talk. Everything that asks the GPU for more than the flat figure is off: the soft 1x picture that stays 1x in a gesture,
 *   no frosted glass, no soft light on the organs, no tilt, no depth of field, no living fluid, no device shadows.
 * Balanced: what the app starts with.
 * Rich: every effect on at the sharpest picture: for a Mac that has the room. (Auto detail is gone: the figure never steps down by itself, his word 19 Dec.)
 */
export function presetValues(id: PresetId): PresetValues {
  switch (id) {
    case 'cool':
      return { blur: false, figureDetail: SOFT, sharpMoving: false, organDepth: false, tilt: false, dof: false, fluidSurface: false, deviceShadow: false };
    case 'balanced':
      return {
        blur: true, figureDetail: FIGURE_DETAIL_DEFAULT, sharpMoving: true,
        organDepth: true, tilt: true, dof: true, fluidSurface: true, deviceShadow: true,
      };
    case 'rich':
      return { blur: true, figureDetail: SHARP, sharpMoving: true, organDepth: true, tilt: true, dof: true, fluidSurface: true, deviceShadow: true };
  }
}

/** The preset these settings are exactly, or null when the switches are a mix of the owner's own ("Custom"). */
export function presetOf(s: Pick<Settings, PresetKey>): PresetId | null {
  return PRESET_IDS.find((id) => { const v = presetValues(id); return PRESET_KEYS.every((k) => s[k] === v[k]); }) ?? null;
}
