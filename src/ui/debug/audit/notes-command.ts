// ?audit, Notes pages: the command he pastes. It is the same line `npm run notes-pages` takes (scripts/notes-pages.mjs), read here so the page makes the same pages the command does:
//   npm run notes-pages -- --talks <ids|all|random:N> --pages <all|first|last|middle|1,3,5-7|random:N> --device <letter> [--random-pages N] [--seed S] [--fresh] [--list]
// Pure (no page, no clock): the reading of the line, and the choices it makes (which talks, which sheets). The seeded draw is the command's own (mulberry32, the same order of draws), so the
// same seed picks the same talks and pages here as in the terminal; tests/audit-notes-command.test.ts holds the two together.

export type Device = 'letter';
/** The line as it was written: words, not yet checked against the talks. */
export interface NotesCommand {
  talks: string;
  pages: string;
  devices: string;
  randomPages: number | null;
  seed: string | null;
  fresh: boolean;
  list: boolean;
  /** `--pdf` (this page's own flag, owner 14 Dec 2026: "put it in audit"): each talk as one real-text PDF, the one Print notes opens, instead of pictures of its pages */
  pdf: boolean;
  /** page pictures too: true unless `--pdf` stands alone; `--with-pdf` is the pictures AND each talk's PDF (what the terminal command makes, and the form's default) */
  pictures: boolean;
  /** what was said about words that were left out (flags the terminal has and a page does not) */
  notes: string[];
}

export const EXAMPLE = 'npm run notes-pages -- --talks random:3 --pages first,middle,last --device both';
const VALUE_FLAGS = ['talks', 'pages', 'device', 'devices', 'random-pages', 'seed', 'out', 'port', 'figure-s'] as const;
const BOOL_FLAGS = ['fresh', 'list', 'pdf', 'with-pdf', 'help'] as const;
/** Flags the terminal takes that mean nothing in a page: said, never an error, so a line pasted from the terminal runs as it is. */
const NOT_HERE: Record<string, string> = {
  out: '--out is not used here: the zip is the answer',
  port: '--port is not used here',
  'figure-s': '--figure-s is not used here (the app draws each figure within its own time limit)',
};

/** The words of a pasted line, as a shell would split them: single and double quotes group, a backslash before a line end joins the lines. Pure. */
export function words(text: string): string[] {
  const t = text.replace(/\\\r?\n/g, ' '), out: string[] = [];
  let cur = '', q: string | null = null, any = false;
  for (const ch of t) {
    if (q) { if (ch === q) q = null; else cur += ch; continue; }
    if (ch === '"' || ch === '\'') { q = ch; any = true; continue; }
    if (/\s/.test(ch)) { if (cur || any) out.push(cur); cur = ''; any = false; continue; }
    cur += ch;
  }
  if (cur || any) out.push(cur);
  return out;
}

export type Read = { ok: true; cmd: NotesCommand } | { ok: false; error: string };

/** Reads the pasted line. Whatever stands before the first `--flag` (`npm run notes-pages --`, `node scripts/notes-pages.mjs`, a prompt sign) is the command's own name and is left out. */
export function readCommand(text: string): Read {
  // (a phone's keyboard turns a typed `--` into a dash and straight quotes into curly ones; a pasted line is not, but a line fixed by hand may be)
  const clean = text.replace(/(^|\s)[\u2013\u2014](?=[A-Za-z])/g, '$1--').replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, '\'');
  const w = words(clean.trim()), first = w.findIndex((x) => x.startsWith('--') && x !== '--');
  if (first < 0) return { ok: false, error: `No flags in that line. Paste a line like: ${EXAMPLE}` };
  const o: Record<string, string | true> = {}, bare: string[] = [], notes: string[] = [];
  let last = '';
  for (let i = first; i < w.length; i++) {
    const a = w[i]!;
    if (a === '--') continue;
    if (!a.startsWith('--')) { bare.push(a); continue; }
    const eq = a.indexOf('='), k = a.slice(2, eq < 0 ? undefined : eq);
    if ((BOOL_FLAGS as readonly string[]).includes(k)) { o[k] = true; last = k; continue; }
    if (!(VALUE_FLAGS as readonly string[]).includes(k)) return { ok: false, error: `Unknown option --${k}. The options are ${[...VALUE_FLAGS, ...BOOL_FLAGS].map((f) => `--${f}`).join(', ')}.` };
    const v = eq >= 0 ? a.slice(eq + 1) : w[i + 1];
    if (v === undefined || (eq < 0 && v.startsWith('--'))) return { ok: false, error: `--${k} needs a value. Example: ${EXAMPLE}` };
    if (eq < 0) i++;
    o[k] = v; last = k;
  }
  // (talk ids written after --talks without quotes: `--talks a b c`)
  if (bare.length) {
    if (last !== 'talks' && o.talks === undefined) return { ok: false, error: `"${bare[0]}" is not part of a flag. Example: ${EXAMPLE}` };
    o.talks = `${String(o.talks ?? '')} ${bare.join(' ')}`.trim();
  }
  for (const k of Object.keys(NOT_HERE)) if (o[k] !== undefined) notes.push(NOT_HERE[k]!);
  const rp = o['random-pages'];
  if (rp !== undefined && !/^\d+$/.test(String(rp))) return { ok: false, error: `--random-pages needs a number (got "${String(rp)}")` };
  const list = o.list === true;
  if (!list && !o.talks) return { ok: false, error: `--talks is needed: talk ids, \`all\` or \`random:N\`. Example: ${EXAMPLE}` };
  return { ok: true, cmd: {
    talks: String(o.talks ?? ''), pages: String(o.pages ?? 'all'), devices: String(o.devices ?? o.device ?? 'letter'),
    randomPages: rp === undefined ? null : Number(rp), seed: o.seed === undefined ? null : String(o.seed), fresh: o.fresh === true, list,
    pdf: o.pdf === true || o['with-pdf'] === true, pictures: o.pdf !== true, notes,
  } };
}

// ---------- the choices (the same as scripts/notes-pages.mjs, in the same order of draws) ----------

/** A seeded random in [0, 1) (mulberry32), so a seed repeats a draw. */
export function rng(seed: number): () => number {
  let a = (Number(seed) >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The number a seed word stands for: a number as it is, any other word by its letters (the command does the same). */
export const seedNumber = (seed: string): number => Number(seed) || [...String(seed)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
/** `n` distinct picks from `list`, in the list's order. */
export function sample<T>(list: readonly T[], n: number, rand: () => number): T[] {
  const idx = list.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j]!, idx[i]!]; }
  return idx.slice(0, Math.max(0, Math.min(n, list.length))).sort((a, b) => a - b).map((i) => list[i]!);
}
/** Which talks: `all`, `random:N`, or ids (commas or spaces). Throws on an id that is not a talk. */
export function chooseTalks(spec: string, all: readonly string[], rand: () => number): string[] {
  const ws = String(spec ?? '').split(/[\s,]+/).filter(Boolean);
  if (!ws.length) throw new Error('--talks needs talk ids, `all` or `random:N` (--list names the ids)');
  const out: string[] = [];
  for (const w of ws) {
    const r = /^random:(\d+)$/.exec(w);
    if (w === 'all') out.push(...all);
    else if (r) out.push(...sample(all, Number(r[1]), rand));
    else if (all.includes(w)) out.push(w);
    else throw new Error(`no talk "${w}" (--list names the ids)`);
  }
  return [...new Set(out)];
}
/** Which sheets of a talk with `total` sheets (1-based, ascending, only ones that exist). A word that matches nothing throws. */
export function choosePages(spec: string, total: number, rand: () => number): number[] {
  const got = new Set<number>();
  for (const w of String(spec ?? 'all').split(/[\s,]+/).filter(Boolean)) {
    let m: RegExpExecArray | null;
    if (w === 'all') for (let i = 1; i <= total; i++) got.add(i);
    else if (w === 'first') got.add(1);
    else if (w === 'last') got.add(total);
    else if (w === 'middle') got.add(Math.ceil(total / 2));
    else if ((m = /^random:(\d+)$/.exec(w))) for (const i of sample(Array.from({ length: total }, (_, k) => k + 1), Number(m[1]), rand)) got.add(i);
    else if ((m = /^(\d+)-(\d+)$/.exec(w))) for (let i = Number(m[1]); i <= Math.min(Number(m[2]), total); i++) got.add(i);
    else if (/^\d+$/.test(w)) { if (Number(w) >= 1 && Number(w) <= total) got.add(Number(w)); }
    else throw new Error(`--pages "${w}" is not all, first, last, middle, a number, a range (5-7) or random:N`);
  }
  return [...got].sort((a, b) => a - b);
}
/** The device: letter, the notes' one sheet (`both` is still read, as letter: the iPhone's smaller sheet is gone, 16 Dec 2026). */
export function chooseDevices(spec: string): Device[] {
  const w = String(spec ?? 'letter').split(/[\s,]+/).filter(Boolean);
  if (!w.length || !w.every((d) => d === 'letter' || d === 'both')) throw new Error(`--device is letter, the notes' one sheet (got "${spec}")`);
  return ['letter'];
}
/** `--random-pages N` across talks: how many sheets each talk gets (N draws over the talks; a talk may get 0). */
export function spreadRandomPages(n: number, talks: readonly string[], rand: () => number): Record<string, number> {
  const per: Record<string, number> = Object.fromEntries(talks.map((t) => [t, 0]));
  for (let i = 0; i < n && talks.length; i++) per[talks[Math.floor(rand() * talks.length)]!]!++;
  return per;
}

/** What a run will do, the choices made. `rand` goes on being drawn from as each talk's sheets are picked (the command's own order). */
export interface Plan {
  talks: string[];
  devices: Device[];
  pages: string;
  perTalk: Record<string, number> | null;
  seed: string;
  fresh: boolean;
  /** each talk as one PDF too (`--pdf`, `--with-pdf`) */
  pdf: boolean;
  /** the page pictures (every line but a bare `--pdf`); false: the PDFs only, and the devices are not used */
  pictures: boolean;
  rand: () => number;
  /** the command as it was read, for the manifest */
  command: string;
  notes: string[];
}
/** The talks and devices a command asks for, drawn from `all` (the talks' ids in their order). Throws with the reason in the person's words. `seedIfNone` is used when the line has no seed. */
export function planOf(cmd: NotesCommand, all: readonly string[], seedIfNone: string, line: string): Plan {
  const seed = cmd.seed ?? seedIfNone, rand = rng(seedNumber(seed));
  const devices = chooseDevices(cmd.devices), talks = chooseTalks(cmd.talks, all, rand);
  const perTalk = cmd.randomPages !== null ? spreadRandomPages(cmd.randomPages, talks, rand) : null;
  return { talks, devices, pages: cmd.pages, perTalk, seed, fresh: cmd.fresh, pdf: cmd.pdf, pictures: cmd.pictures, rand, command: line.trim().replace(/\s+/g, ' '), notes: cmd.notes };
}
/** The sheets (1-based) of talk `id` that a plan takes, of `total`. A talk the random draw gave none takes none. */
export function pagesOf(plan: Plan, id: string, total: number): number[] {
  if (plan.perTalk) return sample(Array.from({ length: total }, (_, k) => k + 1), plan.perTalk[id] ?? 0, plan.rand);
  return choosePages(plan.pages, total, plan.rand);
}
