// What the page adds to a picture's state file for the AI exports (review-model.ts AiExtras): the question the slide asks and the answers (as authored, and the one the room took), the chart
// tables the cards carry for a screen reader (the instrument's data as numbers), and, for the walk whose ticket has no card words, the cards' words. Read from the DOM's text and attributes
// only, no layout: it costs a query and some text, beside the card boxes the capture already reads.
import { useUi } from '../../ui-store.ts';
import { useInteract } from '../../deck/interact-state.ts';
import { wasRight } from '../../../decks/interact.ts';
import { normalizeText, type AiExtras, type AnswerRec, type TableRec } from './review-model.ts';

/** Tables read a picture, rows each, cells each: more is cut and says so. */
const TABLES_MAX = 6, ROWS_MAX = 40, CELL_MAX = 60;

const cellText = (c: Element): string => normalizeText(c.textContent ?? '').slice(0, CELL_MAX);

/** The question on the slide on show and what was answered, or null when the slide asks nothing. */
export function answerNow(doc: Document): AnswerRec | null {
  const u = useUi.getState(), stop = u.stops[u.pos.stop], ask = stop && stop.kind === 'slide' ? stop.slide.interact : undefined;
  if (!ask) return null;
  const s = useInteract.getState(), took = s.committed ? s.answer : null, c = ask.commit;
  const said = doc.querySelector('.pz-int[data-done] .pz-int-said .pz-int-p');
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

/** The words of the cards on show, each led by its card's name (what the walk's state file has no ticket for). */
export function cardWordsNow(doc: Document): string {
  const cards = Array.from(doc.querySelectorAll('.dk-card[data-card]:not([data-phase="out"])'));
  return cards.map((c) => `[${c.getAttribute('data-card')}] ${normalizeText(c.querySelector('.dk-in')?.textContent ?? '')}`).join(' ');
}

/** Everything the AI exports want of the page for one picture. `words`: also the cards' words (the walk). */
export function aiExtras(doc: Document, words = false): AiExtras {
  const answer = answerNow(doc), tables = tablesNow(doc);
  return { ...(words ? { text: cardWordsNow(doc) } : {}), ...(answer ? { answer } : {}), ...(tables.length ? { tables } : {}) };
}
