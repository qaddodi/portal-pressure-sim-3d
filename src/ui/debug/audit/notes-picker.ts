// ?audit, Notes pages: the choices as a form (owner, 17 Dec 2026: "more user friendly instead of having to type NPM whatever"). Which talks, which pages, what to save:
// plain rows to tap, no command to type. The form only writes the command line into the box (notes-form.ts), and the box's line is what runs, so a person can still read it,
// copy it to the terminal or change it by hand. Native controls, no styling beyond spacing: this is the audit's own page, not the learner's app.
import { deckOrder } from '../../../decks/registry.ts';
import { CORE_TALKS, presentTopics } from '../../menu/library.ts';
import { formLine, formWords, START, type FormState, type Made, type PageChoice, type SaveChoice, type TalkChoice } from './notes-form.ts';

export interface Picker {
  el: HTMLElement;
  /** the line the choices make now */
  made(): Made;
  /** the words under the choices, which say what Make will do */
  words(): string;
}

const ROW = 'display:flex;align-items:center;gap:10px;min-height:44px;font-size:14px';
const FIELD = 'min-height:36px;font:inherit;padding:0 8px;box-sizing:border-box;color:inherit;border-radius:8px;'
  + 'background:color-mix(in srgb,currentColor 7%,transparent);border:1px solid color-mix(in srgb,currentColor 40%,transparent)';
const HEAD = 'font-size:13px;font-weight:600;opacity:.7;margin:14px 0 2px';

/** The form. `onChange` is told after every choice, to put the line in the box. */
export function notesPicker(doc: Document, onChange: () => void): Picker {
  const all = deckOrder(), core = CORE_TALKS.filter((id) => all.includes(id));
  const state: FormState = { talks: START.talks, pages: START.pages, save: START.save };
  const el = doc.createElement('div');
  let uid = 0;

  /** A group of radio rows; a row may carry a control that is live only while its row is chosen. */
  const group = (title: string, name: string, rows: { key: string; text: string; extra?: HTMLElement; after?: HTMLElement }[], current: string, pick: (key: string) => void): HTMLElement => {
    const box = doc.createElement('div'), head = doc.createElement('div');
    head.textContent = title; head.style.cssText = HEAD; box.append(head);
    const sync: (() => void)[] = [];
    for (const r of rows) {
      const lab = doc.createElement('label'); lab.style.cssText = `${ROW};cursor:pointer`;
      const inp = doc.createElement('input'); inp.type = 'radio'; inp.name = `${name}${uid}`; inp.value = r.key; inp.checked = r.key === current; inp.style.cssText = 'width:20px;height:20px;margin:0';
      const t = doc.createElement('span'); t.textContent = r.text;
      lab.append(inp, t);
      if (r.extra) lab.append(r.extra);
      inp.onchange = () => { if (!inp.checked) return; pick(r.key); sync.forEach((f) => f()); };
      sync.push(() => { if (r.extra) (r.extra as HTMLInputElement).disabled = !inp.checked; });
      box.append(lab);
      if (r.after) box.append(r.after);
    }
    sync.forEach((f) => f());
    uid++;
    return box;
  };
  const num = (value: number, label: string, set: (n: number) => void): HTMLInputElement => {
    const n = doc.createElement('input'); n.type = 'number'; n.min = '1'; n.max = '99'; n.value = String(value); n.setAttribute('inputmode', 'numeric'); n.setAttribute('aria-label', label);
    n.style.cssText = `width:64px;${FIELD}`;
    n.oninput = () => set(Number(n.value));
    return n;
  };

  // ----- talks
  let rand = 3, talksEl: HTMLElement | null = null;
  const talksBox = (): HTMLElement => talksEl!, ticked = new Set<string>();
  const randTalks = num(rand, 'How many random talks', (n) => { rand = n; if (state.talks.kind === 'random') { state.talks = { kind: 'random', n }; onChange(); } });
  const choose = doc.createElement('details'); choose.style.cssText = 'margin:0 0 0 30px';
  const sum = doc.createElement('summary'); sum.style.cssText = `${ROW};cursor:pointer`; sum.textContent = 'Choose talks';
  choose.append(sum);
  const picks = (): TalkChoice => ({ kind: 'pick', ids: all.filter((id) => ticked.has(id)) });
  const topics = presentTopics();
  const grouped: { label: string; decks: { id: string; title: string }[] }[] = topics.map((g) => ({ label: g.label, decks: g.decks.filter((d) => all.includes(d.id)) })).filter((g) => g.decks.length);
  const seen = new Set(grouped.flatMap((g) => g.decks.map((d) => d.id))), rest = all.filter((id) => !seen.has(id));
  const titled = new Map(topics.flatMap((g) => g.decks.map((d) => [d.id, d.title] as const)));
  if (rest.length) grouped.push({ label: 'Other', decks: rest.map((id) => ({ id, title: titled.get(id) ?? id })) });
  for (const g of grouped) {
    const h = doc.createElement('div'); h.textContent = g.label; h.style.cssText = 'font-size:12px;font-weight:600;opacity:.6;margin:8px 0 0';
    choose.append(h);
    for (const d of g.decks) {
      const lab = doc.createElement('label'); lab.style.cssText = `${ROW};min-height:40px;cursor:pointer`;
      const c = doc.createElement('input'); c.type = 'checkbox'; c.value = d.id; c.style.cssText = 'width:20px;height:20px;margin:0';
      const t = doc.createElement('span'); t.textContent = d.title;
      c.onchange = () => {
        if (c.checked) ticked.add(d.id); else ticked.delete(d.id);
        // (ticking a talk is choosing "Choose talks": the row is picked for them)
        const radio = [...talksBox().querySelectorAll('input')].find((i) => i.type === 'radio' && i.value === 'pick');
        if (radio) radio.checked = true;
        state.talks = picks(); onChange();
      };
      lab.append(c, t); choose.append(lab);
    }
  }
  const talks = group('Which talks', 'nt', [
    { key: 'core', text: `The ${core.length} core talks` },
    { key: 'all', text: `All ${all.length} talks` },
    { key: 'random', text: 'Random talks', extra: randTalks },
    { key: 'pick', text: 'Choose talks…', after: choose },
  ], state.talks.kind, (k) => {
    state.talks = k === 'core' ? { kind: 'core' } : k === 'all' ? { kind: 'all' } : k === 'random' ? { kind: 'random', n: rand } : picks();
    if (k === 'pick') choose.open = true;
    onChange();
  });
  talksEl = talks;

  // ----- pages
  let each = 3, these = '';
  const randPages = num(each, 'How many random pages', (n) => { each = n; if (state.pages.kind === 'random') { state.pages = { kind: 'random', n }; onChange(); } });
  const theseBox = doc.createElement('input'); theseBox.type = 'text'; theseBox.placeholder = '1, 3, 5-7'; theseBox.setAttribute('aria-label', 'Page numbers');
  theseBox.setAttribute('autocapitalize', 'off'); theseBox.setAttribute('autocorrect', 'off');
  theseBox.style.cssText = `width:120px;${FIELD}`;
  theseBox.oninput = () => { these = theseBox.value; if (state.pages.kind === 'these') { state.pages = { kind: 'these', text: these }; onChange(); } };
  const pageChoice = (k: string): PageChoice => (k === 'all' ? { kind: 'all' } : k === 'edges' ? { kind: 'edges' } : k === 'random' ? { kind: 'random', n: each } : { kind: 'these', text: these });
  const pages = group('Which pages of each talk', 'np', [
    { key: 'edges', text: 'The first, middle and last page' },
    { key: 'all', text: 'Every page' },
    { key: 'random', text: 'Random pages', extra: randPages },
    { key: 'these', text: 'These pages', extra: theseBox },
  ], state.pages.kind, (k) => { state.pages = pageChoice(k); onChange(); });

  // ----- what to save
  const save = group('What to save', 'ns', [
    { key: 'both', text: 'Page pictures and a PDF of each talk' },
    { key: 'pages', text: 'Page pictures only' },
    { key: 'pdfs', text: 'PDFs only (the whole talk)' },
  ], state.save, (k) => { state.save = k as SaveChoice; pages.hidden = k === 'pdfs'; onChange(); });

  el.append(talks, pages, save);
  const made = (): Made => formLine(state, core);
  return { el, made, words: () => formWords(state, core.length, all.length) };
}
