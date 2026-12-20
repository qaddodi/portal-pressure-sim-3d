// The original's "thumb" layout (main.js `thumbMQ`): a phone or an iPad held upright keeps two corner chips on top and Treat, Tests, Search, Layers and Settings in a tab row
// at the foot of the dock. A phone held sideways is wider than that and has the laptop's bar, compacted by the stylesheet.
// Read from the one screen class (layout/layout-class.ts), not a media query of its own.
import { isSheetLayout, layoutNow, useLayout } from '../layout/layout-class.ts';

export const isThumb = (): boolean => isSheetLayout(layoutNow());
export const useThumb = (): boolean => isSheetLayout(useLayout());
