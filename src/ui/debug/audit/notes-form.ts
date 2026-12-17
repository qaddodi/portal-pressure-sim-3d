// ?audit, Notes pages: the choices the form makes, as the line `readCommand` reads (pure: no page, no clock; tests/audit-notes-form.test.ts).
// The form never runs anything of its own: it writes the same line a person would paste (`--talks ... --pages ... --with-pdf`), and that line goes through
// readCommand and planOf like any other, so there is one way a run is read and the form cannot make pages the command would not.

/** Which talks. `core` is the 12 of the menu's Core list, `pick` the ones ticked. */
export type TalkChoice = { kind: 'core' } | { kind: 'all' } | { kind: 'random'; n: number } | { kind: 'pick'; ids: readonly string[] };
/** Which sheets of each talk. `these` is the person's own list (`1, 3, 5-7`). */
export type PageChoice = { kind: 'all' } | { kind: 'edges' } | { kind: 'random'; n: number } | { kind: 'these'; text: string };
/** What to save: the page pictures and the PDF of each talk, the pictures alone, or the PDFs alone. */
export type SaveChoice = 'both' | 'pages' | 'pdfs';

export interface FormState { talks: TalkChoice; pages: PageChoice; save: SaveChoice }

/** What the form starts as: the 12 core talks, the first, middle and last sheet of each, with the PDFs. */
export const START: FormState = { talks: { kind: 'core' }, pages: { kind: 'edges' }, save: 'both' };

export type Made = { ok: true; line: string } | { ok: false; error: string };

const count = (n: number): number => Math.max(1, Math.min(99, Math.floor(Number.isFinite(n) ? n : 1)));

/** The line for a form state. `core` is the list of the core talks' ids. Says in words what is missing. */
export function formLine(s: FormState, core: readonly string[]): Made {
  const t = s.talks;
  let talks: string;
  if (t.kind === 'core') talks = core.join(',');
  else if (t.kind === 'all') talks = 'all';
  else if (t.kind === 'random') talks = `random:${count(t.n)}`;
  else if (t.ids.length) talks = t.ids.join(',');
  else return { ok: false, error: 'Choose at least one talk.' };
  const parts = [`--talks ${talks}`];
  if (s.save !== 'pdfs') {
    const p = s.pages;
    let pages: string;
    if (p.kind === 'all') pages = 'all';
    else if (p.kind === 'edges') pages = 'first,middle,last';
    else if (p.kind === 'random') pages = `random:${count(p.n)}`;
    else {
      pages = p.text.trim().replace(/\s*,\s*/g, ',').replace(/\s+/g, ',');
      if (!pages) return { ok: false, error: 'Write which pages, for example 1, 3, 5-7.' };
      if (!/^(\d+(-\d+)?)(,\d+(-\d+)?)*$/.test(pages)) return { ok: false, error: `"${p.text.trim()}" is not a list of pages. Write numbers and ranges, for example 1, 3, 5-7.` };
    }
    parts.push(`--pages ${pages}`);
  }
  parts.push('--device letter');
  if (s.save === 'both') parts.push('--with-pdf'); else if (s.save === 'pdfs') parts.push('--pdf');
  return { ok: true, line: parts.join(' ') };
}

/** The one line under the choices that says what Make will do, in words. */
export function formWords(s: FormState, coreCount: number, allCount: number): string {
  const t = s.talks;
  const talks = t.kind === 'core' ? `the ${coreCount} core talks` : t.kind === 'all' ? `all ${allCount} talks` : t.kind === 'random' ? `${count(t.n)} random talk${count(t.n) === 1 ? '' : 's'}`
    : `${t.ids.length} chosen talk${t.ids.length === 1 ? '' : 's'}`;
  const p = s.pages;
  const rp = count(p.kind === 'random' ? p.n : 1);
  const own = p.kind === 'these' ? `page${/[,-]/.test(p.text) ? 's' : ''} ${p.text.trim() || '…'}` : '';
  const pages = p.kind === 'all' ? 'every page' : p.kind === 'edges' ? 'the first, middle and last page' : p.kind === 'random' ? `${rp} random page${rp === 1 ? '' : 's'}` : own;
  if (s.save === 'pdfs') return `One PDF of each of ${talks}.`;
  return `${s.save === 'both' ? 'A PDF of each talk, and ' : ''}pictures of ${pages} of each of ${talks}.`.replace(/^p/, 'P');
}
