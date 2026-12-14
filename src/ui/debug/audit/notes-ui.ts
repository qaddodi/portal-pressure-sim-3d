// ?audit, Notes pages: the box on both ?audit pages (the Mac's outer page, capture-outer.ts, and the self-test panel `?audit=here`, page.ts). He pastes the command `npm run
// notes-pages` takes, presses
// Make notes pages, and gets one zip: a JPEG of each printed sheet asked for, the notes as text, the laid-out notes as a page to print, a contact sheet, and a manifest and README for
// an outside reader.
// The box owns the reading, the run and the Save; the page it sits on owns the screen while a run goes (its form steps aside, its Stop is the Stop), so a kit says how.
import { zipStream, type ZipFile } from '../../capture/zip.ts';
import { saveFiles } from '../../capture/save-files.ts';
import { deckOrder } from '../../../decks/registry.ts';
import { ensureCaptureStyle } from './capture-style.ts';
import { sizeWords } from './capture-parts.ts';
import { EXAMPLE, planOf, readCommand } from './notes-command.ts';
import { notesZipName } from './notes-pack.ts';
import type { ProgressUi } from './capture-progress-ui.ts';
import type { NotesDone, NotesHost } from './notes-run.ts';

/** What the page the box sits on gives it. */
export interface NotesKit {
  win: Window;
  /** the page's own progress panel, which a run drives */
  prog: ProgressUi;
  /** a line in the page's status */
  status(text: string): void;
  /** the page takes the screen for a run: false when it is busy with another; true once it has put its form aside and cleared Stop */
  begin(): boolean;
  /** the run is over: the page brings its form back */
  end(): void;
  /** Stop was pressed */
  stopped(): boolean;
  /** where the figure frame stands while figures are drawn (on screen, at 1280 x 800: a frame out of view may get no frames) */
  placeFrame(frame: HTMLIFrameElement): () => void;
}

/** The talk ids a line may name, as the notes command lists them. */
const talkIds = (): string[] => deckOrder();

/** The text the box shows for `--list`. */
export const listWords = (ids: readonly string[]): string => `Talk ids (${ids.length}): ${ids.join(', ')}`;

export function notesUi(doc: Document, kit: NotesKit, initial = ''): { el: HTMLElement } {
  ensureCaptureStyle(doc);
  const el = doc.createElement('div'); el.style.cssText = 'flex:1 1 100%;margin:0 0 4px';
  const cap = doc.createElement('div'); cap.textContent = 'NOTES PAGES'; cap.style.cssText = 'font-size:12px;font-weight:600;letter-spacing:.04em;opacity:.6;margin:6px 0';
  const hint = doc.createElement('div'); hint.style.cssText = 'font-size:12px;opacity:.6;margin:0 0 8px';
  hint.textContent = 'Paste the notes-pages command. The pages of the printed Lecture notes come back as one zip of pictures, '
    + 'with the notes as text and a list of every page, for an outside AI to review. '
    + '--talks ids|all|random:N, --pages first,middle,last,1,3-5, --random-pages N, --device letter|iphone|both, --seed S, --fresh (draw the figures again), --list. '
    + 'Add --pdf for each talk as one PDF (the one Print notes opens), or press Make every talk\'s PDF for all of them in one zip.';
  const box = doc.createElement('textarea');
  box.rows = 3; box.placeholder = EXAMPLE; box.value = initial; box.spellcheck = false;
  box.setAttribute('autocapitalize', 'off'); box.setAttribute('autocorrect', 'off'); box.setAttribute('aria-label', 'The notes-pages command');
  box.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin:0 0 8px;padding:8px;font:12px/1.4 ui-monospace,Menlo,monospace;color:inherit;'
    + 'background:color-mix(in srgb,currentColor 7%,transparent);border:1px solid color-mix(in srgb,currentColor 40%,transparent);border-radius:9px;resize:vertical';
  const go = doc.createElement('button'); go.type = 'button'; go.className = 'au-primary ao-primary'; go.textContent = 'Make notes pages';
  go.style.cssText = 'min-height:44px;padding:0 16px;border-radius:9px';
  const all = doc.createElement('button'); all.type = 'button'; all.className = 'au-primary ao-primary'; all.textContent = 'Make every talk\'s PDF';
  all.style.cssText = 'min-height:44px;padding:0 16px;border-radius:9px;margin-left:8px';
  const save = doc.createElement('button'); save.type = 'button'; save.className = 'au-primary ao-primary'; save.hidden = true;
  save.style.cssText = 'min-height:44px;padding:0 16px;border-radius:9px;margin-left:8px';
  const out = doc.createElement('div'); out.style.cssText = 'font-size:13px;margin:8px 0 0;white-space:pre-line;overflow-wrap:anywhere';
  el.append(cap, hint, box, go, all, save, out);

  let busy = false, gen = 0;
  const say = (t: string): void => { out.textContent = t; kit.status(t.split('\n')[0]!); };

  const run = async (): Promise<void> => {
    if (busy) return;
    const line = box.value.trim();
    if (!line) { say(`Paste a command first. Example: ${EXAMPLE}`); return; }
    const read = readCommand(line);
    if (!read.ok) { say(read.error); return; }
    const ids = talkIds();
    if (read.cmd.list) { say(listWords(ids)); return; }
    let plan;
    try { plan = planOf(read.cmd, ids, String(new Date().getTime() % 1000000000), line); } catch (e) { say(String((e as Error)?.message ?? e)); return; }
    if (!kit.begin()) { say('Another run is going: wait for it, or press Stop.'); return; }
    busy = true; gen++; save.hidden = true; save.onclick = null;
    const mine = gen, at = new Date();
    const talks = `${plan.talks.length} talk${plan.talks.length === 1 ? '' : 's'}`;
    kit.prog.start([{ id: 'notes', label: plan.pdf ? `Notes PDFs: ${talks}` : `Notes pages: ${talks}, ${plan.devices.join(' and ')}` }]);
    let at0 = 0, total = Math.max(1, plan.talks.length * 40), last = '';
    const host: NotesHost = {
      doc, win: kit.win, placeFrame: (f) => kit.placeFrame(f),
      say: (t) => { last = t; kit.prog.progress('notes', at0, total, t); },
      step: (n, of) => { at0 = n; total = Math.max(of, n); kit.prog.progress('notes', n, total, last); },
      stopped: () => kit.stopped(),
    };
    let done: NotesDone | null = null, why = '';
    try {
      const m = await import('./notes-run.ts');
      done = await m.runNotesPages(plan, host);
    } catch (e) { why = String((e as Error)?.message ?? e); }
    kit.prog.ended('notes', why, kit.stopped()); kit.prog.finish(kit.stopped()); kit.prog.stop();
    kit.end(); busy = false;
    if (mine !== gen) return;
    if (!done) { say(`The notes pages could not be made: ${why}`); return; }
    const { run: r, files } = done;
    const pages = r.talks.reduce((n, t) => n + Object.values(t.devices).reduce((k, d) => k + d.pages.filter((p) => p.file).length, 0), 0), pdfs = r.talks.filter((t) => t.pdf).length;
    const bad = Object.keys(r.failed).length;
    out.textContent = '';
    const made = plan.pdf ? `${pdfs} PDF${pdfs === 1 ? '' : 's'}` : `${pages} page picture${pages === 1 ? '' : 's'}`;
    say(`${r.stopped ? 'Stopped. ' : 'Done in ' + Math.round(r.seconds) + ' s. '}${made} from ${r.talks.length} talk${r.talks.length === 1 ? '' : 's'}`
      + `${bad ? `; ${bad} talk${bad === 1 ? '' : 's'} gave no pages: ${Object.entries(r.failed).map(([k, v]) => `${k} (${v})`).join('; ')}` : ''}.`
      + `${r.notes.length ? `\n${r.notes.join('\n')}` : ''}${files.length ? '' : '\nNothing to save.'}`);
    if (files.length) await offer(files, notesZipName(r.build, at, plan.pdf), at, mine, plan.pdf);
  };

  /** The zip is made now, so Save is one tap (the share sheet opens only inside a tap, and a tap that waits for a zip is spent). */
  const offer = async (files: ZipFile[], name: string, at: Date, mine: number, pdf: boolean): Promise<void> => {
    save.hidden = false; save.disabled = true; save.textContent = 'Making the zip…';
    const names = files.map((f) => f.name), byName = new Map(files.map((f) => [f.name, f.data] as const));
    try {
      const z = await zipStream(names, (n) => Promise.resolve(byName.get(n) ?? null), at);
      if (mine !== gen) return;
      save.disabled = false; save.textContent = `Save notes ${pdf ? 'PDFs' : 'pages'} (${sizeWords(z.size)})`;
      save.onclick = () => { void saveFiles([new File([z], name, { type: 'application/zip' })]); };
    } catch (e) { save.hidden = true; say(`${out.textContent}\nThe zip could not be made: ${String((e as Error)?.message ?? e)}`); }
  };

  go.onclick = () => { void run(); };
  // (every talk, each as a PDF: the line it runs is shown in the box, so the same can be pasted again)
  all.onclick = () => { if (!busy) { box.value = '--talks all --pdf'; void run(); } };
  return { el };
}
