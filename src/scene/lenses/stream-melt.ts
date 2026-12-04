// How the streams of the Blood origin and First pass lenses melt into each other across a vessel: the ONE pair of numbers every view reads (Mohammad, 4 Dec 2026, option "I" of the
// origin-blend mocks, then "why don't we do it everywhere including in the anatomy view and circuit"; docs/approved/origin-blend.md).
//   lobule/ink.ts pickStream (the lobule's vertices, in TypeScript) and vessels/glsl-shared.ts lensOfAt
//   (the anatomy view's and the Circuit's tubes and skins, in GLSL) are the same rule with these two numbers.
/** The width of a stream's soft edge: the sigma of a gaussian, as a share of the vessel's width. */
export const STREAM_SOFT_EDGE = 0.09;
/** The least share a stream that is in the vessel is drawn with, so a thin one (teal, red) never shrinks to a sliver under its own softness. */
export const STREAM_FLOOR = 0.12;
