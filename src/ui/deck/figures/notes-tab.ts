// The notes' own tab (./?notes=<id>, opened by Print notes, talk/library.ts; routed in src/entry.ts as a page that is not the app): it draws the talk's figures (run.ts, the app in a
// small frame, the only app in this tab) and then lays the notes out in this same page, with no second tap (13 Dec 2026, Mohammad: "I need figures in the notes as you mocked").
// The app the reader left is in its own tab, not in this page: on an iPhone two whole apps in one page were too much, and the page was loaded again with no notes.
import { loadDeck } from '../deck-of.ts';
import { W } from '../words.ts';
import { drawFigures, FIG_WORDS, type Run } from './run.ts';

/** Where a failure is said: the sheet, as the menu says it (deck/words.ts), never a tab that closes on its own. */
const why = (e: unknown): string => {
  const w = (e as { why?: string } | null)?.why;
  return w === 'no-talk' ? W.notFound : w === 'numbers' ? W.notesNumbers : W.notesFailed;
};

/** Draws the talk's figures in this page, then writes the notes into it. `env` is the page (a stand-in in the tests). */
export function runNotesTab(id: string, env: { doc: Document; win: Window } = { doc: document, win: window }): Run {
  const deck = loadDeck(id).catch((): null => null);
  const frameUrl = new URL('./', env.win.location.href).href;
  const run: Run = drawFigures(deck, { doc: env.doc, win: env.win, frameUrl }, (figures) => {
    // (the notes page is its own chunk; written into this page once the frame is gone: deck/handout.ts)
    void import('../handout.ts').then((h) => h.openHandout(deck, env.win, figures)).catch((e: unknown) => run.tell(FIG_WORDS.cant, why(e)));
  }, () => run.tell(FIG_WORDS.cant, W.notFound));
  return run;
}
