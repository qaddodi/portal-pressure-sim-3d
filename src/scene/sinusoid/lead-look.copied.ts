// Copied from the 2D app at b3058ef3 (label-captions.js leadLook, app-01-chrome.css .leader-dot). Kept here since 28 Nov 2026: edit this file directly.
/** The leader's width, the dot's radius and ring width, and the halo's radius (CSS px, as the stage draws them at any zoom). The dot: the stage's paper, ringed in --text-2; the halo: the paper alone. */
export const LEAD_LOOK = { lineWidth: 1, dotR: 2.4, ringWidth: 1.3, haloR: 5 } as const;
