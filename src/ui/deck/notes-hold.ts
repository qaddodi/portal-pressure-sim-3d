// The pictures' bytes stand aside while the sheets are laid out. A figure's picture is an SVG `<image>` whose href is a data URL, often over half a megabyte of base64. The page builder
// lays each sheet in several versions, which clone and move figures and read a height after every change; a browser loads a data URL the moment its element is made or restyled
// (decoding the base64 and looking the picture up), so each forced layout paid for every picture again: 43 s of reflow on Lobule, 1.3 GB of memory (15 Dec, the print-reliability
// thread's profile). Layout reads only the image's width and height attributes, never the bytes, so while the builder works every picture carries a one-pixel stand-in, and each
// clone with it; once the sheets are laid the bytes go back, in the figure and in every clone of it.

/** A one-pixel picture: what an image says while the sheets are laid out. The number after `#` says whose bytes it stands for. */
export const STAND_IN = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
/** The pictures below this are left as they are: a short data URL costs nothing to load. */
export const HOLD_MIN_CHARS = 2000;

const HREFS = ['href', 'xlink:href', 'src'] as const;
const picturesOf = (root: Element): Element[] => {
  const out: Element[] = [];
  const walk = (e: Element): void => {
    const tag = e.tagName.toLowerCase();
    if (tag === 'image' || tag === 'img') out.push(e);
    for (const k of Array.from(e.children)) walk(k);
  };
  walk(root);
  return out;
};

/** Puts a stand-in in every long data-URL picture under `root`; the returned function puts the bytes back under whatever root it is given (the sheets, which hold clones of the pictures). */
export function holdPictures(root: Element): (into: Element) => number {
  const bytes: string[] = [];
  const seen = new Map<string, number>();
  for (const el of picturesOf(root)) {
    for (const a of HREFS) {
      const v = el.getAttribute(a);
      if (!v || v.length < HOLD_MIN_CHARS || !v.startsWith('data:')) continue;
      let n = seen.get(v);
      if (n === undefined) { n = bytes.length; bytes.push(v); seen.set(v, n); }
      el.setAttribute(a, `${STAND_IN}#${n}`);
    }
  }
  return (into) => {
    let back = 0;
    if (!bytes.length) return back;
    for (const el of picturesOf(into)) {
      for (const a of HREFS) {
        const v = el.getAttribute(a);
        if (!v || !v.startsWith(STAND_IN)) continue;
        const b = bytes[Number(v.slice(STAND_IN.length + 1))];
        if (b !== undefined) { el.setAttribute(a, b); back++; }
      }
    }
    return back;
  };
}
