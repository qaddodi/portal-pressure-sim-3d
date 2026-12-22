// A card's own height glides when its content asks (17 Nov 2026, Mohammad's "nothing pops", and option A's tray: the card's foot jumped as a tray opened).
// The card is laid out at its new height at once; what is seen moves by transforms only (FLIP): its plate, the glass the figure's GPU draws from the plate's
// box, is scaled from the old height to the new about the edge that stays (the top on the shelf, the foot on a phone's card, which stands on its foot), and
// on a phone's card the words ride from where they stood, since its top moved. The glass reads a scaled plate's box in every frame while it moves
// (glass-gl.js: a transform it cannot follow by itself is read again each frame), and keeps the plate's own round corners at every height.
// Content asks with an 'ac-resize' event from inside the card, sent just before the change it makes (stent-editor.js: a tray opening, moving or going);
// a card that is entering, leaving or turning to another structure never glides (B, 13 Nov: that is the old card out and the new one in).
// The same glide serves every sheet with a plate (Mohammad's play-test, 17 Nov: the Treat card's height snapped when a tab changed or Changes opened, and the
// list that was leaving was cut in half): `ride` names the parts that stand below the change (the Changes row under the tabs' list), which start where they
// stood and ride to their place, and `cut` the parts whose lower edge opens (or closes) with the plate, by a clip-path, so what comes in is uncovered downward
// and what goes out is not cut before the plate has left it; `free` names a scroller of the sheet (its body, which clips at the sheet's new foot) that lets what
// rides and what is uncut show past its edge for as long as the glide runs (.glide-free, app-08-cards.css).

/** The keyframes for a card going from h0 to h1 px tall: the plate's scale, and on a card standing on its foot, the words' ride. */
export function glideFrames(h0: number, h1: number, foot: boolean): { origin: string; plate: Keyframe[]; words: Keyframe[] | null } {
  const k = h0 / h1, d = h1 - h0;
  return {
    origin: foot ? '50% 100%' : '50% 0',
    plate: [{ transform: `scaleY(${k.toFixed(4)})` }, { transform: 'none' }],
    words: foot ? [{ transform: `translateY(${d.toFixed(1)}px)` }, { transform: 'none' }] : null,
  };
}

/** The keyframes of a part whose lower edge opens from the old extent (px) to the new: a clip-path that keeps `pad` px round the box, as the box's own cut does. */
export function cutFrames(h0: number, h1: number, pad = 6): Keyframe[] {
  return [{ clipPath: `inset(-${pad}px -${pad}px ${(h1 - h0 - pad).toFixed(1)}px -${pad}px)` }, { clipPath: `inset(-${pad}px)` }];
}
/** The keyframes of a part standing below the change: it starts where it stood (the new height less the old, back up) and rides to its place. */
export function rideFrames(h0: number, h1: number): Keyframe[] {
  return [{ transform: `translateY(${(h0 - h1).toFixed(1)}px)` }, { transform: 'none' }];
}

