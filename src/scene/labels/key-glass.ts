// The lens key's clip (--kg-w, --kg-h: the glass behind the key, PresenterBar) and its glide's curve and time (--glide-ease, --glide-ms), written on the key layer and nowhere above it.
// They were written on the page's root and eased on <body>: a registered length that inherits, so each frame of the glide, and each write, worked out the styles of the whole page
// again (about 1,500 elements, 25 to 140 ms each on the snapshot's software renderer, 12 Dec trace). On the layer only its keys are worked out again. The last values are kept, so a
// layer that mounts after they were written takes them up.
const last = new Map<string, string>();
let layer: HTMLElement | null = null;

/** Writes the key glass's values (custom property name to value) on the key layer, and keeps them for a layer that mounts later. */
export function setKeyGlass(v: Record<string, string>): void {
  for (const [k, x] of Object.entries(v)) { last.set(k, x); layer?.style.setProperty(k, x); }
}
/** The key layer's ref (LabelLayer): the kept values are written on it as it mounts. */
export function keyGlassLayer(el: HTMLElement | null): void {
  layer = el;
  if (el) for (const [k, x] of last) el.style.setProperty(k, x);
}
