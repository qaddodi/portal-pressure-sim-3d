// ?audit, Notes pages: the words of the zip (README-FIRST.md, manifest.json, pages.md) and its name, from what a run found. Pure: a run's record in, text out (tests/audit-notes-pack.test.ts).
// The zip is the audit's shape for a reviewer that cannot open the app: a README first, a manifest that lists every page, the page pictures, a contact sheet and the notes as text.
import type { Device } from './notes-command.ts';

/** One printed sheet as the run found it. */
export interface PageRec {
  page: number;
  of: number;
  /** the picture's path in the zip, or null when it could not be made */
  file: string | null;
  /** the sheet's words, a text file in the zip */
  text: string | null;
  /** the 3D figures (and their plates) on the sheet, and the charts */
  figures: number;
  charts: number;
  /** the figure numbers the sheet prints ("Fig. 3"), in order */
  figureNos: string[];
  /** 'ok', or why there is no picture */
  picture: string;
  width?: number;
  height?: number;
  /** what the drawing was checked against the page's own layout (letters, lines of words, figures), as words */
  checked?: string;
  /** faults of the page's own layout the picture shows faithfully (words under a figure, a background not drawn) */
  warnings?: string[];
  /** the share of the picture that is not paper-white (a blank picture shows as under 0.002) */
  ink?: number;
}
export interface DeviceRec {
  sheets: number;
  /** what sheet it is: Letter */
  sheet: string;
  /** the talk's laid-out notes as one page you can open and print, in the zip */
  html: string | null;
  pages: PageRec[];
}
export interface TalkRec {
  id: string;
  title: string;
  figures: { asked: number; drawn: number; how: string };
  /** the talk's PDF (a run with `--pdf`): its path in the zip and its size */
  pdf?: { file: string; bytes: number; pages?: number; letters?: number; drawn?: number; lost?: number };
  devices: Partial<Record<Device, DeviceRec>>;
}
/** What a run found, for the files. */
export interface NotesRun {
  build: string;
  at: string;
  userAgent: string;
  /** the command as it was read, the seed it drew with, and the devices and talks it came to */
  command: string;
  seed: string;
  devices: Device[];
  /** every talk the command named, in order (the ones the run never reached are the ones neither made nor failed) */
  asked: string[];
  talks: TalkRec[];
  /** talks that gave no pages, with why */
  failed: Record<string, string>;
  stopped: boolean;
  /** why a run ended early, in words (empty when it did not) */
  stopWhy: string;
  notes: string[];
  contact: Partial<Record<Device, string[]>>;
  seconds: number;
}

export const SCHEMA = 'notes-pages/1';
const p2 = (n: number): string => String(n).padStart(2, '0');
const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? '' : 's'}`;

/** The talks the command named that the run neither made nor failed: it ended before them. */
export const notReached = (r: NotesRun): string[] => r.asked.filter((id) => !r.talks.some((t) => t.id === id) && !(id in r.failed));

/** The zip's name: the build and the time, as the audit's other zips are. `kind`: page pictures, PDFs, or both (`true` and `false` are the older pdf flag). */
export type ZipKind = 'pages' | 'pdfs' | 'both';
export const notesZipName = (build: string, at: Date, kind: ZipKind | boolean = 'pages'): string => {
  const what = kind === true ? 'pdfs' : kind === false ? 'pages' : kind === 'both' ? 'pages-pdfs' : kind;
  const day = `${at.getFullYear()}${p2(at.getMonth() + 1)}${p2(at.getDate())}`, time = `${p2(at.getHours())}${p2(at.getMinutes())}${p2(at.getSeconds())}`;
  return `portal-pressure-notes-${what}-${build.replace(/[^\w.-]+/g, '-') || 'dev'}-${day}-${time}.zip`;
};
/** A page's file stem: the talk, the device and the sheet number. */
export const pageStem = (talk: string, device: Device, n: number): string => `${talk}-${device}-${p2(n)}`;

const pagesOf = (r: NotesRun): { t: TalkRec; d: Device; rec: DeviceRec; p: PageRec }[] =>
  r.talks.flatMap((t) => (Object.keys(t.devices) as Device[]).flatMap((d) => t.devices[d]!.pages.map((p) => ({ t, d, rec: t.devices[d]!, p }))));

/** manifest.json: every talk, device and page the run made, with the figure count, so a reviewer (or a script) can pick pages without opening the pictures. */
export function manifestJson(r: NotesRun): string {
  const pages = pagesOf(r);
  return `${JSON.stringify({
    schema: SCHEMA, build: r.build, madeAt: r.at,
    taken: {
      command: r.command, seed: r.seed, devices: r.devices, asked: r.asked, made: r.talks.map((t) => t.id), failed: Object.keys(r.failed),
      notReached: notReached(r), stopped: r.stopped, stopWhy: r.stopWhy,
    },
    device: r.userAgent, seconds: Math.round(r.seconds),
    counts: {
      talks: r.talks.length, failedTalks: Object.keys(r.failed).length, pdfs: r.talks.filter((t) => t.pdf).length, pages: pages.length,
      pictures: pages.filter((x) => x.p.file).length, withoutPicture: pages.filter((x) => !x.p.file).length,
    },
    talks: r.talks.map((t) => ({
      id: t.id, title: t.title, figures: t.figures, pdf: t.pdf,
      devices: Object.fromEntries((Object.keys(t.devices) as Device[]).map((d) => {
        const v = t.devices[d]!;
        return [d, { sheets: v.sheets, sheet: v.sheet, html: v.html, pages: v.pages }];
      })),
    })),
    failed: r.failed, contactSheets: r.contact, notes: r.notes,
  }, null, 1)}\n`;
}

/** pages.md: the same list as lines a person reads: talk, page, device, figures, file. */
export function pagesMd(r: NotesRun): string {
  const out = [`# Notes pages (build ${r.build})`, '', `\`${r.command}\``, ''];
  for (const d of r.devices) {
    out.push(`## ${d}`, '');
    for (const c of r.contact[d] ?? []) out.push(`- contact sheet: ${c}`);
    for (const { t, d: dev, p } of pagesOf(r)) {
      if (dev !== d) continue;
      const charts = p.charts ? `, ${plural(p.charts, 'chart')}` : '';
      out.push(`- ${t.id} page ${p.page} of ${p.of}: ${plural(p.figures, 'figure')}${charts} · ${p.file ?? `no picture (${p.picture})`}`);
    }
    out.push('');
  }
  const pdfs = r.talks.filter((t) => t.pdf);
  const said = (t: TalkRec): string => {
    const f = t.pdf!;
    return `${Math.round(f.bytes / 1024)} KB${f.pages ? `, ${f.pages} pages, ${f.drawn} of ${f.letters} letters drawn, ${f.lost} without a glyph` : ''}`;
  };
  if (pdfs.length) out.push('## PDFs', '', ...pdfs.map((t) => `- ${t.id}: ${t.pdf!.file} (${said(t)})`), '');
  for (const [id, why] of Object.entries(r.failed)) out.push(`FAILED ${id}: ${why}`);
  return `${out.join('\n')}\n`;
}

const PDF_LINE = '`pdf/<talk>.pdf`: each talk\'s notes as one PDF, made by the app on this device the way Print notes makes it '
  + '(real text that can be selected and searched, the app\'s own fonts embedded, the 3D figures as pictures). Open one with any PDF viewer.';
const SHEET_WORDS: Record<string, string> = { letter: 'a US Letter print' };

/** README-FIRST.md: what is in the zip, how it was made, and what it is not. Written for the reader who gets only this file. */
export function readmeFirst(r: NotesRun): string {
  const pages = pagesOf(r), shot = pages.filter((x) => x.p.file).length, pdfCount = r.talks.filter((t) => t.pdf).length;
  const what = pdfCount && shot ? `${plural(pdfCount, 'PDF')} and ${plural(shot, 'page picture')}` : pdfCount ? plural(pdfCount, 'PDF') : plural(shot, 'page picture');
  const l: string[] = [
    '# Printed lecture notes: pages to review', '',
    `Build ${r.build}, made ${r.at}${r.stopped ? ' (stopped early: only what was finished is here)' : ''}.`,
    `Taken: \`${r.command}\` (seed ${r.seed}).`,
    `Asked for ${plural(r.asked.length, 'talk')} (${r.asked.join(', ')}): ${r.talks.length} made${Object.keys(r.failed).length ? `, ${Object.keys(r.failed).length} failed (below)` : ''}`
      + `${notReached(r).length ? `, ${notReached(r).length} NOT REACHED (${notReached(r).join(', ')}): the run ended early because ${r.stopWhy || 'it was stopped'}` : ''}.`, '',
    `${what} from ${plural(r.talks.length, 'talk')}${Object.keys(r.failed).length ? `; ${plural(Object.keys(r.failed).length, 'talk')} gave none (below)` : ''}.`, '',
    '## What these are', '',
    ...(pdfCount ? [PDF_LINE, ''] : []),
    'The pages of the app\'s printed Lecture notes (Print notes), laid out by the app\'s own notes engine on this device with the real 3D figures drawn by the app, one JPEG a page. '
      + 'The engine lays a talk out as sheets (two columns, figures with the text wrapped round them, charts, tables, the questions at the end); each picture is one sheet at about 200 dpi.',
    ...r.devices.map((d) => `- **${d}**: ${SHEET_WORDS[d] ?? d}.`), '',
    '## How to read the zip', '',
    '1. `contact-<device>.jpg`: the pages side by side, to see the whole run at once.',
    '2. `pages/<talk>-<device>-NN.jpg`: one printed sheet. NN is the sheet\'s number in its talk (the manifest says how many sheets the talk has).',
    '3. `manifest.json`: every talk, device and page: how many figures and charts are on it, the figure numbers it prints, the paper, and whether its picture was made.',
    '4. `text/<talk>-<device>-NN.txt`: the words printed on that sheet, for checking the picture against its text.',
    `5. \`html/<talk>-<device>.html\`: the whole talk's notes laid out as one page; open it and Print > Save as PDF for the full file`
      + `${pdfCount ? '.' : ' (a browser page cannot write a PDF itself, so no PDF is in this zip).'}`,
    '6. `pages.md`: the same list as plain lines.', '',
    '## What it is not', '',
    '- The pictures are drawn, letter by letter and figure by figure, at the places the browser put them when the notes engine laid the page out (the page is never laid out a second time), '
      + 'not printed to paper or a PDF, so print-only rules (page breaks, the `@page` box, colour adjust) are not applied. Each drawing is checked against the layout it came from '
      + '(every letter, every figure, ink where each line of words lies); a page that does not pass is listed under "Pages without a picture" and is not written.',
    '- Figures are drawn at the app\'s Mac size (1280 x 800) and placed by the engine; they are the app\'s picture of each slide, not a recording of a real patient.',
    '- A talk is never printed with a stand-in: one whose figures could not all be drawn, or whose charts printed their waiting words, '
      + 'is listed under "Talks that gave no pages", with no page of it.', '',
  ];
  const missing = pages.filter((x) => !x.p.file);
  if (missing.length) {
    l.push('## Pages without a picture', '');
    for (const { t, d, p } of missing.slice(0, 40)) l.push(`- ${t.id} ${d} page ${p.page}: ${p.picture}`);
    if (missing.length > 40) l.push(`- … and ${missing.length - 40} more (manifest.json)`);
    l.push('');
  }
  const warned = pages.filter((x) => x.p.warnings?.length);
  if (warned.length) {
    l.push('## Faults of the page layout itself', '', 'These are in the laid-out page the picture was drawn from (the same layout Print notes prints), not in the picture:', '');
    for (const { t, d, p } of warned.slice(0, 40)) l.push(`- ${t.id} ${d} page ${p.page}: ${p.warnings!.join('; ')}`);
    if (warned.length > 40) l.push(`- … and ${warned.length - 40} more (manifest.json)`);
    l.push('');
  }
  const blank = pages.filter((x) => x.p.file && (x.p.ink ?? 1) < 0.002);
  if (blank.length) {
    const names = blank.slice(0, 12).map((x) => `${x.t.id} ${x.d} p${x.p.page}`).join(', ');
    l.push('## Pictures that look blank', '', `${blank.length} picture(s) came out almost white and may be wrong: ${names}. Treat them as not taken.`, '');
  }
  if (Object.keys(r.failed).length) {
    l.push('## Talks that gave no pages', '');
    for (const [id, why] of Object.entries(r.failed)) l.push(`- ${id}: ${why}`);
    l.push('');
  }
  if (r.notes.length) l.push('## Notes from the run', '', ...r.notes.map((n) => `- ${n}`), '');
  l.push('## The device', '', r.userAgent, '');
  return l.join('\n');
}
