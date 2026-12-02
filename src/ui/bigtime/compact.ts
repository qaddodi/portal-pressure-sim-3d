// Whether the Chart is laid out for a small screen: the chart on top with the story under it and "What to graph" raised from the foot (a phone, or any screen under 760 x 520 or in sheet mode),
// instead of the chart at the left with its side column (Story | What to graph). One rule for the card (TimelineCard.tsx) and the doors that open it (open.ts).
import { surfaceModeOf } from '../surface/mode.ts';

export const chartCompact = (vp: { w: number; h: number }, thumb: boolean = surfaceModeOf(vp.w, vp.h) === 'sheet'): boolean => thumb || vp.w < 760 || vp.h < 520;
