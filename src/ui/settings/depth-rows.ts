// The "Figure depth (3D only)" rows of Settings: the steps beyond 2D the owner approved on 19 Nov 2026 ("Yes do all properly"), each behind its own switch so the figure can be
// compared with 2D. Words are short and plain; 2D has no such rows (they are not in the parity table).
import type { DepthKey } from '../../state/settings.ts';

export interface DepthRow { key: DepthKey; label: string; hint: string; icon: string; /** The hint on a device that asks before it reads its motion (iOS). */ hintAsk?: string }
export const DEPTH_ROWS: readonly DepthRow[] = [
  { key: 'organDepth', label: 'Organ depth', hint: 'Soft light and shade on the organs', icon: 'shade' },
  {
    key: 'tilt', label: 'Gentle tilt', hint: 'The figure leans a few degrees as you tilt the device', icon: 'tilt',
    hintAsk: 'The figure leans a few degrees as you tilt the device. Your device asks before it shares its motion',
  },
  { key: 'dof', label: 'Depth of field', hint: 'Softens the far side in the liver dive (laptop only)', icon: 'aperture' },
  { key: 'fluidSurface', label: 'Living fluid', hint: 'Ascites with soft edges, a rippling surface and a pale rim (off: a plain, still surface)', icon: 'wave' },
  { key: 'deviceShadow', label: 'Device shadows', hint: 'A soft shadow under catheters and scopes, on the tissue beneath (off: no shadow)', icon: 'shadow' },
];

/** Auto detail (N1): 3D only, so it is not in the 2D parity table. It sits under the Figure detail steps it works with. */
export const AUTO_DETAIL_ROW = { label: 'Auto detail', hint: 'Lets the figure soften itself when it runs slow, and sharpen again when it settles. Figure detail is the most it will use', icon: 'detail-auto' };

/**
 * Preview pill (Settings › Diagnostics, preview builds only; 3D only, so not in the 2D parity table): shows or hides the orange build tab at the top edge.
 * The build and "Update now" are one row at the top of Settings (SettingsSheet BuildRow), whether or not the pill is shown.
 */
export const BUILD_PILL_ROW = {
  label: 'Preview pill', hint: 'The orange tab at the top that names this build; tap it to load the newest', icon: 'info',
  updateHint: 'Loads the newest build and comes back to this same screen',
};
