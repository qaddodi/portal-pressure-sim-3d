// A book is never short of a talk without saying so (16 Dec 2026: one talk's notes that could not be drawn, the NCPH talk's ⅓ and ⅔ with no glyph in the
// PDF's fonts, made the whole Complete Book fail, all 43 talks lost for one bad page). A chapter that cannot be made is dropped by `eachChapter` and
// named, with its reason, on the book's last page (`leftOutPage`), drawn in the same fonts and the same way as every other page. A talk's own PDF has
// one chapter, so it still fails with its reason, and so does a book of which no chapter could be made.
import { PdfDraw, type Pixels } from './pdf-draw.ts';
import { PdfFonts } from './pdf-fonts.ts';

/** Runs `run` for each of `n` chapters. When `isolate`, a chapter that throws is `undo`ne, kept in the answer (its number and error) and the rest go on; otherwise the first throw ends it.
 *  Every chapter failing throws the first error, so a book with nothing in it is never written. */
export async function eachChapter(
  n: number, run: (chapter: number) => Promise<void>, o: { isolate: boolean; undo(chapter: number): void },
): Promise<{ chapter: number; error: unknown }[]> {
  const left: { chapter: number; error: unknown }[] = [];
  for (let chapter = 0; chapter < n; chapter++) {
    try { await run(chapter); } catch (error) {
      if (!o.isolate) throw error;
      o.undo(chapter); left.push({ chapter, error });
      console.warn(`[notes] chapter ${chapter + 1} of ${n} left out:`, error);
    }
  }
  if (left.length === n && n > 0) throw left[0]!.error;
  return left;
}

/** An error as one short line for a page. Pure. */
export const reasonOf = (e: unknown): string => String((e as Error)?.message ?? e).replace(/\s+/g, ' ').trim().slice(0, 240);

/** The words of the page that names what was left out. */
export const LEFT_OUT_WORDS = {
  title: 'Left out of this book',
  lead: 'The notes of these talks could not be made into pages, so they are not in this book. Print each talk\'s own notes from its menu to try again.',
} as const;

const PAGE = { left: 0, top: 0, width: 816, height: 1056 } as const, MARGIN = 72;
const TITLE = '600 22px Inter', BODY = '400 13px Inter', NAME = '600 14px Inter';
// lint-ok raw-colour: the printed page's ink, as the paper is white whatever the look
const INK = 'rgb(20, 24, 31)', SOFT = 'rgb(86, 94, 106)';

/** `text` broken into lines no wider than `max` px at the font set on `g`. Pure given the measure. */
export function wrapLines(text: string, max: number, width: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && width(next) > max) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The page: the title, the lead, and for each talk left out its name and why. Drawn on a Letter sheet in the PDF's own fonts (Inter). */
export async function leftOutPage(
  fonts: PdfFonts, items: readonly { label: string; why: string }[], raster: (img: CanvasImageSource, w: number, h: number) => Pixels | null,
): Promise<PdfDraw> {
  await fonts.prepare([TITLE, BODY, NAME].map((f) => PdfFonts.key(f, '', '')));
  const g = new PdfDraw(fonts, PAGE, raster);
  g.fillStyle = 'rgb(255, 255, 255)'; g.fillRect(0, 0, PAGE.width, PAGE.height); // lint-ok raw-colour: the paper
  const room = PAGE.width - 2 * MARGIN;
  let y = MARGIN + 22;
  const put = (font: string, ink: string, text: string, lead: number): void => {
    g.font = font; g.fillStyle = ink;
    for (const l of wrapLines(text, room, (s) => g.measureText(s).width)) { g.fillText(l, MARGIN, y); y += lead; }
  };
  put(TITLE, INK, LEFT_OUT_WORDS.title, 34);
  put(BODY, SOFT, LEFT_OUT_WORDS.lead, 20);
  y += 14;
  for (const it of items) {
    if (y > PAGE.height - MARGIN) break;
    put(NAME, INK, it.label, 20);
    put(BODY, SOFT, it.why, 18);
    y += 12;
  }
  return g;
}
