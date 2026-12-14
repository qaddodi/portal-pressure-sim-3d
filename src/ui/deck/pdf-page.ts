// A drawn page, written into the PDF (notes-pdf.ts): its content stream, the pictures it names (with their transparency), the shadings and transparencies, and the page object;
// and the pages tree, the catalog and the information that close the file. Reads what pdf-draw.ts collected; knows nothing of the notes.
import { n3, pdfText, type PdfFile } from './pdf-file.ts';
import type { PdfDraw, Pixels } from './pdf-draw.ts';

/** A picture's pixels as the PDF holds them: the colour (RGB, three bytes a pixel) and, when any pixel is not opaque, the transparency (one byte a pixel). */
export function splitPixels(px: Pixels): { rgb: Uint8Array; alpha: Uint8Array | null } {
  const n = px.w * px.h, rgb = new Uint8Array(n * 3), alpha = new Uint8Array(n);
  let clear = false;
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    rgb[j] = px.rgba[i * 4]!; rgb[j + 1] = px.rgba[i * 4 + 1]!; rgb[j + 2] = px.rgba[i * 4 + 2]!;
    const a = px.rgba[i * 4 + 3]!; alpha[i] = a; if (a < 255) clear = true;
  }
  return { rgb, alpha: clear ? alpha : null };
}

/** Writes one drawn page under `parent`; returns the page's object number. */
export async function addPage(pdf: PdfFile, parent: number, draw: PdfDraw): Promise<number> {
  const content = await pdf.addPacked('', new TextEncoder().encode(draw.content()));
  const xobj: string[] = [];
  for (const im of draw.images) {
    const { rgb, alpha } = splitPixels(im.px);
    const mask = alpha ? await pdf.addPacked(`/Type /XObject /Subtype /Image /Width ${im.px.w} /Height ${im.px.h} /ColorSpace /DeviceGray /BitsPerComponent 8`, alpha) : 0;
    const id = await pdf.addPacked(`/Type /XObject /Subtype /Image /Width ${im.px.w} /Height ${im.px.h} /ColorSpace /DeviceRGB /BitsPerComponent 8${mask ? ` /SMask ${mask} 0 R` : ''}`, rgb);
    xobj.push(`/${im.name} ${id} 0 R`);
  }
  const fonts = [...draw.fontRes].map(([name, obj]) => `/${name} ${obj} 0 R`).join(' ');
  const gs = [...draw.alphas].map(([a, name]) => `/${name} << /Type /ExtGState /ca ${a} /CA ${a} >>`).join(' ');
  const sh = draw.shadings.map((s) => `/${s.name} ${s.dict}`).join(' ');
  const part = (key: string, body: string): string => (body ? ` /${key} << ${body} >>` : '');
  const res = `<< /ProcSet [/PDF /Text /ImageC]${part('Font', fonts)}${part('XObject', xobj.join(' '))}${part('ExtGState', gs)}${part('Shading', sh)} >>`;
  return pdf.add(`<< /Type /Page /Parent ${parent} 0 R /MediaBox [0 0 ${n3(draw.widthPt)} ${n3(draw.heightPt)}] /Resources ${res} /Contents ${content} 0 R >>`);
}

/** Closes the file: the pages tree (reserved as `pagesId` before the first page), the catalog and the information; the finished bytes. */
export function closePdf(pdf: PdfFile, pagesId: number, pages: readonly number[], title: string): Uint8Array {
  if (!pages.length) throw new Error('a PDF needs a page');
  pdf.write(pagesId, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((p) => `${p} 0 R`).join(' ')}] >>`);
  const root = pdf.add(`<< /Type /Catalog /Pages ${pagesId} 0 R /PageLayout /OneColumn /ViewerPreferences << /DisplayDocTitle true >> >>`);
  const info = pdf.add(`<< /Title ${pdfText(title)} /Producer ${pdfText('Portal Pressure Simulator 3D')} >>`);
  return pdf.finish(root, info);
}
