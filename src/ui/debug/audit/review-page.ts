// What the page adds to a picture's state file for the AI exports (review-model.ts AiExtras): the question the slide asks and the answers (as authored, and the one the room took), the chart
// tables the cards carry for a screen reader (the instrument's data as numbers), and, for the walk whose ticket has no card words, the cards' words. Read from the DOM's text and attributes
// only, no layout: it costs a query and some text, beside the card boxes the capture already reads.
import { useUi } from '../../ui-store.ts';
import { useInteract } from '../../deck/interact-state.ts';
import { wasRight } from '../../../decks/interact.ts';
import { normalizeText, visibleWords, readerWords, type AiExtras, type AnswerRec, type TableRec } from './review-model.ts';

/** Tables read a picture, rows each, cells each: more is cut and says so. */
const TABLES_MAX = 6, ROWS_MAX = 40, CELL_MAX = 60;

// (a cell prints a number and carries a screen-reader span beside it, "10" and "10 mmHg": textContent glues them, "1010 mmHg".
//  What is seen is the cell's text; a cell that shows none, an arrow, has its reader words)
const cellText = (c: Element): string => (visibleWords(c) || readerWords(c)).slice(0, CELL_MAX);

/** The question on the slide on show and what was answered, or null when the slide asks nothing. */
export function answerNow(doc: Document): AnswerRec | null {
  const u = useUi.getState(), stop = u.stops[u.pos.stop], ask = stop && stop.kind === 'slide' ? stop.slide.interact : undefined;
  if (!ask) return null;
  const s = useInteract.getState(), took = s.committed ? s.answer : null, c = ask.commit;
  // (the chosen option's own cell when the question lists one per option, else the block's first line: a guess, a reveal)
  const said = doc.querySelector('.pz-int[data-done] .pz-int-said .pz-int-fb[data-on] .pz-int-p') ?? doc.querySelector('.pz-int[data-done] .pz-int-said .pz-int-p');
  if (c.kind === 'choose') {
    const options = c.options.map((o, i) => ({ text: o.text, right: wasRight(c, i) }));
    const out: AnswerRec = { kind: 'choose', prompt: normalizeText(ask.prompt), options, expected: options.flatMap((o, i) => (o.right ? [i] : [])), selected: took };
    if (took !== null && options[took]) { out.selectedText = options[took]!.text; out.selectedRight = options[took]!.right; }
    if (said) out.feedback = normalizeText(said.textContent ?? '').slice(0, 160);
    return out;
  }
  const feedback = said ? { feedback: normalizeText(said.textContent ?? '').slice(0, 160) } : {};
  return { kind: 'predict', prompt: normalizeText(ask.prompt), selected: null, ...(c.unit ? { unit: c.unit } : {}), guess: took, ...feedback };
}

/** The tables of the cards on show (a chart's data for a screen reader sits in a hidden one): its caption, head and rows. */
export function tablesNow(doc: Document): TableRec[] {
  const out: TableRec[] = [];
  for (const t of Array.from(doc.querySelectorAll('.dk-card table'))) {
    if (out.length >= TABLES_MAX) break;
    const all = Array.from(t.querySelectorAll('tr')).map((r) => Array.from(r.querySelectorAll('th, td')).map(cellText)).filter((r) => r.some((x) => x));
    if (!all.length) continue;
    const headRow = t.querySelector('thead tr'), head = headRow ? Array.from(headRow.querySelectorAll('th, td')).map(cellText) : [];
    const rows = (headRow ? all.slice(1) : all).slice(0, ROWS_MAX);
    const card = t.closest('.dk-card')?.getAttribute('data-card') ?? '', caption = normalizeText(t.querySelector('caption')?.textContent ?? '');
    out.push({ card, caption, head, rows, ...(all.length - (headRow ? 1 : 0) > ROWS_MAX ? { truncated: true } : {}) });
  }
  return out;
}

const cardsOnShow = (doc: Document): Element[] => Array.from(doc.querySelectorAll('.dk-card[data-card]:not([data-phase="out"])'));

/** The words of the cards on show as a person sees them, each led by its card's name, in the ticket's own form (`[case] words | [teach] words`). */
export function cardWordsNow(doc: Document): string {
  return cardsOnShow(doc).map((c) => `[${c.getAttribute('data-card')}] ${visibleWords(c)}`).join(' | ');
}
/** What the cards say only to a screen reader, led by the card's name. */
export function readerWordsNow(doc: Document): string {
  return cardsOnShow(doc).map((c) => ({ name: c.getAttribute('data-card'), w: readerWords(c) })).filter((x) => x.w).map((x) => `[${x.name}] ${x.w}`).join(' | ');
}
/** The app's own readings for the slide (the model's numbers, as the cards were given them), to two decimals. */
export function readingsNow(): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const [k, v] of Object.entries(useUi.getState().readings)) if (v === null || (typeof v === 'number' && Number.isFinite(v))) out[k] = v === null ? null : Math.round(v * 100) / 100;
  return out;
}

/** Everything the AI exports want of the page for one picture. */
export function aiExtras(doc: Document): AiExtras {
  const answer = answerNow(doc), tables = tablesNow(doc), reader = readerWordsNow(doc), readings = readingsNow();
  return {
    words: cardWordsNow(doc), ...(reader ? { reader } : {}), ...(Object.keys(readings).length ? { readings } : {}), ...(answer ? { answer } : {}), ...(tables.length ? { tables } : {}),
  };
}
