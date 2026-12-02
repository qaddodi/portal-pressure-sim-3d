// The History control of the top bar, the play bar and Settings toggles the Chart on its Story side (bigtime/open.ts): History's list lives in the Chart's sheet now (2 Dec).
import { registerFeature } from '../shell/features.ts';
import { toggleChart } from '../bigtime/open.ts';
export function startHistory(): () => void { return registerFeature('history', () => toggleChart('story')); }
