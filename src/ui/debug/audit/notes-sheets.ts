// ?audit, Notes pages: one printed sheet as a picture, made in this browser from the sheet the notes engine laid out (handout.ts layOutSheets), so the picture is the same layout Print notes prints,
// drawn by the same engine that laid it out. A browser cannot write a PDF, so a sheet is cut out of the laid-out page as a picture the one way a page can draw itself: the sheet's own markup and
// styles inside an SVG `foreignObject` (fonts and pictures inlined, so nothing is fetched while it draws), drawn to a canvas, written as a JPEG. The two halves: the text of that SVG (pure;
// tests/audit-notes-sheets.test.ts) and the drawing (the page's own canvas).
import { clock } from '../../../clock/frame.ts';

const XHTML = 'http://www.w3.org/1999/xhtml';
/** A font file named in the notes' own style text. */
const FONT_URL = /url\((https?:\/\/[^)\s"']+\.woff2)\)/g;

/** Base 64 of bytes, in chunks (one call with a whole font would overflow the argument list). Pure. */
export function base64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
}

/** The notes' style text with each font file it names put in as a data address, so a picture of a sheet needs nothing from the network. `get` reads a file's bytes (null when it cannot);
 *  the files it could not read are listed, and their `url()` is left as it was. Pure but for `get`. */
export async function inlineFonts(css: string, get: (url: string) => Promise<Uint8Array | null>): Promise<{ css: string; missing: string[] }> {
  const urls = [...new Set([...css.matchAll(FONT_URL)].map((m) => m[1]!))], data = new Map<string, string>(), missing: string[] = [];
  for (const u of urls) {
    const b = await get(u).catch((): null => null);
    if (b && b.length) data.set(u, `data:font/woff2;base64,${base64(b)}`); else missing.push(u);
  }
  return { css: css.replace(FONT_URL, (all, u: string) => (data.has(u) ? `url(${data.get(u)})` : all)), missing };
}

/** What a sheet's picture needs on top of the page's own styles: the sheet alone at its own size (no screen margin, shadow, scaling or fade-in; the page's ground is the paper's). */
export const SHEET_ONLY = `html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
main, .layout { margin: 0 !important; padding: 0 !important; max-width: none !important; animation: none !important; }
.full.paged { zoom: 1 !important; }
.full.paged .sheet { margin: 0 !important; box-shadow: none !important; }`;

/** The SVG text of one sheet: `shell` is the sheet's markup inside a copy of its page's `#full` (serialized as XHTML), `css` the page's styles (fonts inlined), `w` x `h` the sheet in
 *  CSS px, drawn at `scale`.
 *  `bodyClass` is the page's body class (the notes' screen rules read `body.sheets`). The page's `html` and `body` are real elements inside the foreign object, so its selectors match
  *  as on the page. Pure. */
export function sheetSvg(o: { css: string; shell: string; bodyClass: string; w: number; h: number; scale: number }): string {
  const W = Math.round(o.w), H = Math.round(o.h), pw = Math.round(o.w * o.scale), ph = Math.round(o.h * o.scale);
  const cls = o.bodyClass.replace(/[^\w -]/g, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="0 0 ${W} ${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">`
    + `<html xmlns="${XHTML}" lang="en"><head><style><![CDATA[${o.css}\n${SHEET_ONLY}]]></style></head><body class="${cls}"><main>${o.shell}</main></body></html>`
    + '</foreignObject></svg>';
}

/** One sheet as the page's markup: a copy of `full` (its classes and the sizes it holds as inline custom properties) with only `sheet` inside, at its own size, as XHTML text. */
export function sheetShell(full: HTMLElement, sheet: HTMLElement): string {
  const shell = full.cloneNode(false) as HTMLElement;
  shell.removeAttribute('id');
  shell.style.setProperty('--sheet-fit', '1');
  shell.append(sheet.cloneNode(true));
  return new XMLSerializer().serializeToString(shell);
}

/** The share of a picture's pixels that are not paper-white, 0 to 1, read from a small copy: a sheet that came out as nothing is told from one that is only quiet. */
export function inkShare(src: HTMLCanvasElement): number {
  const w = 64, h = Math.max(1, Math.round((64 * src.height) / Math.max(1, src.width))), small = src.ownerDocument.createElement('canvas');
  small.width = w; small.height = h;
  const c = small.getContext('2d', { willReadFrequently: true });
  if (!c) return 1;
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(src, 0, 0, w, h);
  const px = c.getImageData(0, 0, w, h).data;
  let ink = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i]! < 245 || px[i + 1]! < 245 || px[i + 2]! < 245) ink++;
  return ink / (w * h);
}

/** A sheet's picture. `thumb` is a small copy for the contact sheet. */
export interface SheetPicture { jpeg: Uint8Array; width: number; height: number; thumb: HTMLCanvasElement; ink: number; tries: number }

const drawn = (doc: Document, svg: string): Promise<HTMLImageElement> => new Promise((ok, no) => {
  const img = doc.createElement('img'), bytes = new TextEncoder().encode(svg);
  img.onload = () => { ok(img); };
  img.onerror = () => { no(new Error('the browser could not draw this sheet from its markup')); };
  img.src = `data:image/svg+xml;base64,${base64(bytes)}`;
});

/** The sheet's picture, as a JPEG of `w` x `h` CSS px at `scale`. A first draw that comes out blank (Safari can draw a foreign object empty the first time) is made once more after a moment.
 *  Throws with the reason when the browser will not draw it or will not give the pixels back (a canvas it marks as not its own). */
export async function pictureOf(doc: Document, svg: string, w: number, h: number, scale: number, quality = 0.88, thumbW = 320): Promise<SheetPicture> {
  const pw = Math.round(w * scale), ph = Math.round(h * scale);
  let tries = 0, cv: HTMLCanvasElement | null = null, ink = 0;
  for (; tries < 2; tries++) {
    const img = await drawn(doc, svg);
    cv = doc.createElement('canvas'); cv.width = pw; cv.height = ph;
    const g = cv.getContext('2d');
    if (!g) throw new Error('no canvas to draw the sheet on');
    g.fillStyle = '#fff'; g.fillRect(0, 0, pw, ph); g.drawImage(img, 0, 0, pw, ph);
    ink = inkShare(cv);
    if (ink > 0.002) { tries++; break; }
    await new Promise<void>((ok) => { clock.afterReal(ok, 250, 'notes-pages'); });
  }
  if (!cv) throw new Error('no picture');
  const blob = await new Promise<Blob | null>((ok) => { try { cv!.toBlob((b) => { ok(b); }, 'image/jpeg', quality); } catch { ok(null); } });
  if (!blob) throw new Error('the browser would not give the sheet\'s pixels back (it marks a drawing of markup as not its own)');
  const th = doc.createElement('canvas'), tw = Math.min(thumbW, pw);
  th.width = tw; th.height = Math.max(1, Math.round((tw * ph) / pw));
  th.getContext('2d')?.drawImage(cv, 0, 0, th.width, th.height);
  cv.width = 0; cv.height = 0;
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), width: pw, height: ph, thumb: th, ink, tries };
}

/** Contact sheets: the thumbnails of one device's pages, labelled, `across` to a row and `per` to a sheet, as JPEGs. */
export async function contactSheets(doc: Document, items: readonly { thumb: HTMLCanvasElement; label: string }[], o: { across?: number; per?: number } = {}): Promise<Uint8Array[]> {
  const across = o.across ?? 4, per = o.per ?? 12, gap = 14, cap = 22, out: Uint8Array[] = [];
  for (let k = 0; k * per < items.length; k++) {
    const part = items.slice(k * per, (k + 1) * per), cols = Math.min(across, part.length), cw = Math.max(...part.map((p) => p.thumb.width));
    const rows = Math.ceil(part.length / cols), ch = Math.max(...part.map((p) => p.thumb.height)) + cap;
    const cv = doc.createElement('canvas'); cv.width = gap + cols * (cw + gap); cv.height = gap + rows * (ch + gap);
    const g = cv.getContext('2d');
    if (!g) continue;
    g.fillStyle = '#e9e9ec'; g.fillRect(0, 0, cv.width, cv.height);
    g.font = '12px system-ui, sans-serif'; g.textBaseline = 'top';
    part.forEach((p, i) => {
      const x = gap + (i % cols) * (cw + gap), y = gap + Math.floor(i / cols) * (ch + gap);
      g.fillStyle = '#fff'; g.fillRect(x, y, p.thumb.width, p.thumb.height); g.drawImage(p.thumb, x, y);
      g.fillStyle = '#222'; g.fillText(p.label, x, y + p.thumb.height + 5);
    });
    const blob = await new Promise<Blob | null>((ok) => { try { cv.toBlob((b) => { ok(b); }, 'image/jpeg', 0.85); } catch { ok(null); } });
    if (blob) out.push(new Uint8Array(await blob.arrayBuffer()));
    cv.width = 0; cv.height = 0;
  }
  return out;
}
