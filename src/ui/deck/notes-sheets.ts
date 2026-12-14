// ?audit, Notes pages: the files and pictures of the printed sheets. The sheet is drawn by notes-paint.ts from the layout the notes engine made (never laid out a second time); this file holds the
// font files the page names (inlined so a figure's picture needs nothing from the network), the JPEG of a drawn sheet and the contact sheets.
import { clock } from '../../clock/frame.ts';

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
export interface SheetPicture { jpeg: Uint8Array; width: number; height: number; thumb: HTMLCanvasElement; ink: number }

/** A drawn sheet written as a JPEG at `quality`, with a small copy (`thumbW` wide) for the contact sheet. Throws with the reason when the browser will not give the pixels back. */
export async function jpegOf(doc: Document, cv: HTMLCanvasElement, quality = 0.88, thumbW = 320): Promise<SheetPicture> {
  const pw = cv.width, ph = cv.height, ink = inkShare(cv);
  const blob = await new Promise<Blob | null>((ok) => { try { cv.toBlob((b) => { ok(b); }, 'image/jpeg', quality); } catch { ok(null); } });
  if (!blob) throw new Error('the browser would not give the sheet\'s pixels back');
  const th = doc.createElement('canvas'), tw = Math.min(thumbW, pw);
  th.width = tw; th.height = Math.max(1, Math.round((tw * ph) / pw));
  th.getContext('2d')?.drawImage(cv, 0, 0, th.width, th.height);
  await new Promise<void>((ok) => { clock.afterReal(ok, 0, 'notes-pages'); });
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), width: pw, height: ph, thumb: th, ink };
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

/** A picture as pixels, for a PDF: `src` drawn on a canvas `w` x `h` CSS px at `perPx` pixels to a px (an SVG figure is drawn at that size, so it is as sharp as its pixels),
 *  then let go. Null when the browser will not give the pixels. */
export function pixelsOf(doc: Document, src: CanvasImageSource, w: number, h: number, perPx: number, maxPixels = 6_000_000): { w: number; h: number; rgba: Uint8ClampedArray } | null {
  const k = Math.min(perPx, Math.sqrt(maxPixels / Math.max(1, w * h))), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
  const cv = doc.createElement('canvas');
  cv.width = cw; cv.height = ch;
  try {
    const g = cv.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(src, 0, 0, cw, ch);
    return { w: cw, h: ch, rgba: g.getImageData(0, 0, cw, ch).data };
  } catch { return null; } finally { cv.width = 0; cv.height = 0; }
}

/** A picture's colour as a JPEG for a PDF: its pixels laid over paper white (a clear pixel is white, so a figure's edge never darkens with black), at `quality`.
 *  Null when the browser will not. */
export async function jpegOfPixels(doc: Document, px: { w: number; h: number; rgba: Uint8ClampedArray }, quality = 0.92): Promise<Uint8Array | null> {
  const out = new Uint8ClampedArray(px.rgba.length);
  for (let i = 0; i < px.rgba.length; i += 4) {
    const a = px.rgba[i + 3]! / 255;
    for (let c = 0; c < 3; c++) out[i + c] = Math.round(px.rgba[i + c]! * a + 255 * (1 - a));
    out[i + 3] = 255;
  }
  const cv = doc.createElement('canvas');
  cv.width = px.w; cv.height = px.h;
  try {
    const g = cv.getContext('2d');
    if (!g) return null;
    g.putImageData(new ImageData(out, px.w, px.h), 0, 0);
    const blob = await new Promise<Blob | null>((ok) => { try { cv.toBlob((b) => { ok(b); }, 'image/jpeg', quality); } catch { ok(null); } });
    return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
  } catch { return null; } finally { cv.width = 0; cv.height = 0; }
}
