// Page 1 of the notes on their loading sheet (docs/decisions.md, 22 Dec: "speed + screen B"): the talk's own words, laid by the notes' own page maker, with an empty place where its figure goes,
// and the same page again with the figure once it is drawn, easing in over the first. It is only a picture of the page: the PDF is laid on its own and never reads anything here.
import { clock } from '../../../clock/frame.ts';
import { turns } from '../../../clock/slice.ts';
import type { Deck } from '../../../decks/schema.ts';
import { fadeAway } from '../../fade-dom.ts';
import { readBox } from '../../layout-snap.ts';
import { D_SMALL, EASE_ARRIVE } from '../../motion.ts';
import { bakedCutOf, copiedOf } from '../../../decks/hp/copied-of.ts';
import { recipeOf } from '../notes-recipe.ts';
import { wordsSig } from './keep.ts';

/** What the recorder keeps of a talk's page 1 (scripts/notes-recipes.mjs --own): the words it was made of, the notes' page count, and the figures of the blocks that open on page 1, their pictures
 *  taken out (`bare`): a place as large and as shaped as the figure that will come. */
export interface FirstRecord { words: string; pages: number; figs: Record<string, string> }
const recordOf = (id: string): Promise<FirstRecord | null> =>
  import(`../first-pages/${id}.json`).then((m: { default: FirstRecord }) => m.default, () => null);

/** The talk's words as a short signature, the same on every screen (a small screen cuts some slides once more: the cuts every screen shares are signed). */
export const talkSig = (d: Deck): string => wordsSig(bakedCutOf(d.id) ?? copiedOf(d.id) ?? d);

const CLEAR = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
/** A figure with its picture taken out, marked so its names are not shown. Pure. */
export const bare = (svg: string): string => svg.replace(/^<svg /, '<svg data-bare="" ').replace(/(href=")data:image[^"]*/g, `$1${CLEAR}`);
/** The drawn figure in the recorded one's place: its picture and names, with the outline page 1 was laid round, so the words stand still while it comes in. Pure. */
export const placed = (rec: string, svg: string): string => rec.slice(0, rec.indexOf('>') + 1).replace(' data-bare=""', '') + svg.slice(svg.indexOf('>') + 1);

/** A Letter sheet at its own size, CSS px (notes-lay-base.ts sheetBox, at 96 to the inch). */
const SHEET_W = 816;
/** How long page 1, or its figure, takes to ease in, ms. */
export const PAGE_IN_MS = 500;
const PAGE_CSS = 'html, body, main, .full { margin: 0 !important; padding: 0 !important; max-width: none !important; overflow: hidden; }'
  + ' .bar { display: none !important; } .layout { animation: none !important; }'
  + ' .full.paged .sheet { margin: 0 !important; box-shadow: none !important; border-radius: 0 !important; } svg[data-bare] > *, .rail .pg { visibility: hidden; }';

export interface FirstPage {
  /** the talk is known: its page count, or null where no record says, and page 1 as soon as its numbers are in */
  open(deck: Deck): Promise<number | null>;
  /** a figure was drawn: page 1 takes it once all of its own are in */
  took(block: string, figures: ReadonlyMap<string, string>): void;
  /** the walk is over: page 1 with whatever was drawn, if it does not stand yet */
  last(figures: ReadonlyMap<string, string>): void;
  close(): void;
}

/** Page 1 in `slot`, the white page of the loading sheet. */
export function firstPage(doc: Document, slot: HTMLElement): FirstPage {
  let deck: Deck | null = null, rec: FirstRecord | null = null, top: HTMLIFrameElement | null = null, ready = false, whole = false, closed = false, n = 0;
  const fit = (): void => { const k = readBox(slot).width / SHEET_W; for (const f of slot.querySelectorAll('iframe')) f.style.transform = `scale(${k.toFixed(4)})`; };
  const win = doc.defaultView;
  win?.addEventListener('resize', fit);
  const drop = (f: HTMLElement): void => { fadeAway(f, D_SMALL, EASE_ARRIVE, (fn, ms) => clock.afterReal(fn, ms, 'notes-page')); };
  /** Lays page 1 with `figures` and eases it in over the one that stands; false where it could not be laid (the sheet then keeps its white page). */
  const lay = async (figures: ReadonlyMap<string, string>): Promise<boolean> => {
    const d = deck, mine = ++n, late = (): boolean => closed || mine !== n;
    if (!d) return false;
    const h = await import('../handout.ts'), html = await h.handoutPage(d, figures);
    if (late()) return false;
    const f = doc.createElement('iframe');
    f.className = 'nf-paper'; f.tabIndex = -1; f.title = 'Page 1 of the notes'; f.setAttribute('aria-hidden', 'true'); f.setAttribute('inert', '');
    slot.append(f);
    const w = f.contentWindow, turn = turns();
    if (!w) { f.remove(); return false; }
    w.document.open(); w.document.write(html); w.document.close();
    w.document.head.append(Object.assign(w.document.createElement('style'), { textContent: PAGE_CSS }));
    // (the version of page 1 the record keeps, while the words are the ones it was made of)
    const recipe = rec && rec.words === talkSig(d) ? recipeOf(d.id) ?? null : null;
    await h.layOutSheets(w, { first: true, recipe, rest: () => turn.give() ?? undefined });
    w.document.getElementById('full')?.style.setProperty('--sheet-fit', '1');
    if (late()) { f.remove(); return false; }
    fit();
    const under = top;
    top = f;
    f.setAttribute('data-in', '');
    if (under) clock.afterReal(() => drop(under), PAGE_IN_MS, 'notes-page');
    return true;
  };
  const tried = (p: Promise<boolean>): void => { p.catch((e: unknown) => console.warn('[notes] page 1 was not shown:', e)); };
  return {
    async open(d) {
      deck = d; whole = ready = false; rec = await recordOf(d.id);
      const known = rec?.words === talkSig(d);
      if (closed || deck !== d) return null;
      if (rec) {
        const figs = new Map(Object.entries(rec.figs));
        tried(import('../notes-charts.ts').then((m) => m.numbersBaked(d)).then((baked) => {
          if (!baked || whole || deck !== d) return false;
          ready = true;
          return lay(figs);
        }));
      }
      return known ? rec!.pages : null;
    },
    took(block, figures) {
      const bared = rec?.figs ?? {}, need = Object.keys(bared);
      if (whole || !need.includes(block) || !need.every((k) => figures.has(k)) || !ready) return;
      whole = true;
      tried(lay(new Map(need.map((k) => [k, placed(bared[k]!, figures.get(k)!)]))));
    },
    last(figures) {
      if (whole) return;
      whole = true;
      tried(lay(figures));
    },
    close() { closed = true; win?.removeEventListener('resize', fit); },
  };
}
