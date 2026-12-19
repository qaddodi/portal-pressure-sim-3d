// Whether the Chart is laid out for a small screen: the Chart, the Story and What to graph as three pages under one switch (a phone held upright, an upright iPad, or any
// screen under 760 x 520), instead of the chart at the left with its side column (Story | What to graph). A phone held sideways is 874 to 956 wide but only 402 to 440 tall:
// it gets the side column, and the sheet takes the whole screen there (owner, 3 Dec, S2: "Do what you recommend"; docs/approved/chart-home.md). One rule for the card (TimelineCard.tsx).
import { surfaceModeOf } from '../surface/mode.ts';
import { layoutClassOf } from '../layout/card-rules.ts';

export const chartCompact = (vp: { w: number; h: number }, thumb: boolean = surfaceModeOf(vp.w, vp.h) === 'sheet'): boolean =>
  thumb || vp.w < 760 || (vp.h < 520 && layoutClassOf(vp.w, vp.h) !== 'phone-side');
