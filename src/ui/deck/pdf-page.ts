// A drawn page, written into the PDF (notes-pdf.ts): its content stream, the pictures it names (with their transparency), the shadings and transparencies, and the page object;
// and the pages tree, the catalog and the information that close the file. Reads what pdf-draw.ts collected; knows nothing of the notes.
import { deflate, n3, pdfText, type PdfFile } from './pdf-file.ts';
import type { Jpeg, PdfDraw, Pixels } from './pdf-draw.ts';
import { inTurns, turns, type Turn } from '../../clock/slice.ts';
import { AUTHOR } from '../shell/words.ts';

/** Pixels split in one step of `splitSteps`: about a millisecond of work on a phone, so a 6 MP figure is many short steps, never one long task (clock/slice.ts). */
export const SPLIT_STEP = 1 << 17;

/** `splitPixels` as a walk that may rest after every SPLIT_STEP pixels. */
export function* splitSteps(px: Pixels): Generator<void, { rgb: Uint8Array; alpha: Uint8Array | null }, void> {
  const n = px.w * px.h, rgb = new Uint8Array(n * 3), alpha = new Uint8Array(n);
  let clear = false;
  for (let from = 0; from < n; from += SPLIT_STEP) {
    const to = Math.min(n, from + SPLIT_STEP);
    for (let i = from, j = from * 3; i < to; i++, j += 3) {
      rgb[j] = px.rgba[i * 4]!; rgb[j + 1] = px.rgba[i * 4 + 1]!; rgb[j + 2] = px.rgba[i * 4 + 2]!;
      const a = px.rgba[i * 4 + 3]!; alpha[i] = a; if (a < 255) clear = true;
    }
    if (to < n) yield;
  }
  return { rgb, alpha: clear ? alpha : null };
}

/** A picture's pixels as the PDF holds them: the colour (RGB, three bytes a pixel) and, when any pixel is not opaque, the transparency (one byte a pixel). */
export function splitPixels(px: Pixels): { rgb: Uint8Array; alpha: Uint8Array | null } {
  const walk = splitSteps(px);
  for (;;) { const r = walk.next(); if (r.done) return r.value; }
}

/** A picture is written as a JPEG, not as lossless pixels, only when it has at least this many pixels and the JPEG is under this share of the lossless size
 *  (a flat chart is smaller lossless and stays sharp; a shaded 3D picture is about a third the size). */
export const JPEG_MIN_PIXELS = 40_000, JPEG_SHARE = 0.6;

/** Writes one drawn page under `parent`; returns the page's object number. `jpeg` makes a JPEG of a picture's colour (over white), or null when it cannot: it is tried for each large picture
 *  and used when it is much the smaller (the transparency stays lossless either way). `turn` is the long work's turns: each picture rests between its steps. */
export async function addPage(
  pdf: PdfFile, parent: number, draw: PdfDraw, o: { jpeg?(px: Pixels): Promise<Uint8Array | null>; turn?: Turn } = {},
): Promise<number> {
  const turn = o.turn ?? turns();
  const content = await pdf.addPacked('', new TextEncoder().encode(draw.content()));
  const xobj: string[] = [];
  for (const im of draw.images) {
    await turn.give();
    if (im.jpeg) { xobj.push(`/${im.name} ${await addJpeg(pdf, im.jpeg, im.mask ?? null, turn)} 0 R`); continue; }
    if (!im.px) continue;
    const { rgb, alpha } = await inTurns(splitSteps(im.px), turn);
    await turn.give();
    const mask = alpha ? await pdf.addPacked(`/Type /XObject /Subtype /Image /Width ${im.px.w} /Height ${im.px.h} /ColorSpace /DeviceGray /BitsPerComponent 8`, alpha) : 0;
    const dict = `/Type /XObject /Subtype /Image /Width ${im.px.w} /Height ${im.px.h} /ColorSpace /DeviceRGB /BitsPerComponent 8${mask ? ` /SMask ${mask} 0 R` : ''}`;
    const z = await deflate(rgb), cut = o.jpeg && im.px.w * im.px.h >= JPEG_MIN_PIXELS ? await o.jpeg(im.px).catch((): null => null) : null;
    const id = cut && cut.length < JPEG_SHARE * z.data.length
      ? pdf.add(`${dict} /Filter /DCTDecode`, cut)
      : pdf.add(`${dict}${z.packed ? ' /Filter /FlateDecode' : ''}`, z.data);
    xobj.push(`/${im.name} ${id} 0 R`);
  }
  const fonts = [...draw.fontRes].map(([name, obj]) => `/${name} ${obj} 0 R`).join(' ');
  const gs = [...draw.alphas].map(([a, name]) => `/${name} << /Type /ExtGState /ca ${a} /CA ${a} >>`).join(' ');
  const sh = draw.shadings.map((s) => `/${s.name} ${s.dict}`).join(' ');
  const part = (key: string, body: string): string => (body ? ` /${key} << ${body} >>` : '');
  const res = `<< /ProcSet [/PDF /Text /ImageC]${part('Font', fonts)}${part('XObject', xobj.join(' '))}${part('ExtGState', gs)}${part('Shading', sh)} >>`;
  return pdf.add(`<< /Type /Page /Parent ${parent} 0 R /MediaBox [0 0 ${n3(draw.widthPt)} ${n3(draw.heightPt)}] /Resources ${res} /Contents ${content} 0 R >>`);
}

/** The transparency of a JPEG written as it is: one byte a pixel, the alpha of `mask`. */
function maskBytes(mask: Pixels): Uint8Array {
  const n = mask.w * mask.h, out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = mask.rgba[i * 4 + 3]!;
  return out;
}

/** A JPEG written into the PDF as it is (DCTDecode), with its transparency as a soft mask of its own size (the PDF stretches a mask over the picture, smoothly: /Interpolate). */
async function addJpeg(pdf: PdfFile, j: Jpeg, mask: Pixels | null, turn: Turn): Promise<number> {
  const m = mask
    ? await pdf.addPacked(`/Type /XObject /Subtype /Image /Width ${mask.w} /Height ${mask.h} /ColorSpace /DeviceGray /BitsPerComponent 8 /Interpolate true`, maskBytes(mask))
    : 0;
  await turn.give();
  const cs = j.comps === 1 ? '/DeviceGray' : '/DeviceRGB';
  return pdf.add(`/Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace ${cs} /BitsPerComponent 8${m ? ` /SMask ${m} 0 R` : ''} /Filter /DCTDecode`, j.bytes);
}

/** A time as a PDF writes it: D:YYYYMMDDHHmmSS and the zone's offset. */
export function pdfDate(d: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0'), off = -d.getTimezoneOffset(), a = Math.abs(off);
  return `D:${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`
    + `${off < 0 ? '-' : '+'}${two(Math.floor(a / 60))}'${two(a % 60)}'`;
}

/** Closes the file: the pages tree (reserved as `pagesId` before the first page), the catalog and the information; the finished bytes. */
export function closePdf(pdf: PdfFile, pagesId: number, pages: readonly number[], title: string, made: Date = new Date()): Uint8Array {
  if (!pages.length) throw new Error('a PDF needs a page');
  pdf.write(pagesId, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((p) => `${p} 0 R`).join(' ')}] >>`);
  const root = pdf.add(`<< /Type /Catalog /Pages ${pagesId} 0 R /PageLayout /OneColumn /Lang (en-US) /ViewerPreferences << /DisplayDocTitle true >> >>`);
  const info = pdf.add(`<< /Title ${pdfText(title)} /Author ${pdfText(AUTHOR)} /Producer ${pdfText('Portal Pressure Simulator 3D')} /CreationDate (${pdfDate(made)}) >>`);
  return pdf.finish(root, info);
}
