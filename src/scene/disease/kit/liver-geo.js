// @ts-check
// The liver's surface: its outline sampled from the artwork and the sites of the regenerative nodules. Both follow
// from the artwork alone, so they are computed ahead (scripts/liver-geo.mjs writes liver-geo-data.js) rather than on
// every load, which spent most of a second (several on a phone) before the figure appeared. If the outline in
// anatomy.js changes, its hash no longer matches and the stage computes them live until the data is regenerated.

// A seeded random stream, so the surface is the same on every load.
export const seeded = (/** @type {number} */ seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };   // alloc-rare: geometry made once: called by the stage's sampleLiver only while the liver's base is not yet built (morphLiver: if (!baseLiver)), the result kept; the stored geometry (liver-geo-data.js) replaces nodularSites

