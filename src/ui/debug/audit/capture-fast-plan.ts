// ?audit's fast capture (capture-fast.ts), the parts that need no page: which pictures a request takes, what each is called, the loop that takes them through the snapshot host's
// prepare, verify and release (src/debug/snapshot, docs/snapshot.md), and the per-slide millisecond log that goes in the zip. Pure of the page (the page hands in `deps`), so a Node test
// drives all of it (tests/capture-fast.test.ts).
import type { AnyTarget, SlideTarget, Stats, Ticket, Verdict } from '../../../debug/snapshot/types.ts';
import type { Ledger } from '../../../clock/ledger.ts';
import { opOf, OPS, OP_WORDS, type Phase, type Op } from './capture-progress.ts';
import type { Req } from '../../../debug/snapshot/coordinator.ts';
import { CHOICE_MAX } from '../../capture/capture-model.ts';
import { picturesOf, type StopProc } from '../../../debug/snapshot/static/pictures.ts';

/** A stop of a talk as the plan reads it (presenter-machine `stopsOf`): the title and the check are stops too, but no slide. */
export interface FastStop {
  kind: 'title' | 'slide' | 'check'; slideId?: string; title: string;
  /** the beats the slide has (its case card, its slide, its added beats) */
  beats: number;
  /** its procedure: the steps and the beat they play on (a picture at the end of each step) */
  proc?: StopProc | null;
  /** the slide plays days on its figure (a time-lapse): each picture is of the days done, and one more is of day 0 (`lapseStartOf`) */
  lapse?: boolean;
}
export interface FastDeck { id: string; title: string; stops: readonly FastStop[] }

/** One picture the run takes. */
export interface FastItem {
  deck: string; deckTitle: string;
  /** the stop in the talk (0 the title: the first slide is 1), the name a pick uses (`deck:stop`) */
  stop: number;
  beat: number; beats: number; slideId: string; title: string;
  /** the procedure step the picture stands at the end of (0 the first), null for the beat as it opens; `of` counts the procedure's steps (0 for a beat's picture) */
  step: number | null; stepsOf: number;
  /** the picture's number in the talk's folder and contact sheet: `3`, or `3.2` for the second beat of slide 3 */
  n: string;
  /** the folder, number and name the files carry, without an extension: `07-ascites/04-02-the-first-tap` */
  base: string;
  /** the target's output id (a plain lower-case name, targets.ts SAFE_ID) */
  id: string;
  /** a stop that is no slide: the talk's title or its check (`slideId` is then the same word) */
  edge?: 'title' | 'check';
  /** the phone's second view of this slide (the card column slid, or the instrument tucked): taken after the slide's first view, named for it (`view`, capture-model.ts captureViews) */
  dock?: boolean;
  view?: string;
  /** a time-lapse slide's picture is at one of the days' two rests (decks/hp/lapse-view.ts): `end` the days done (every plain picture of the slide), `start` day 0 (its extra picture, `-start`) */
  lapse?: 'start' | 'end';
  /** a picture of the slide after this control was pressed (its words): the item is then a child of a slide's picture, taken inside the same held request (takeChoices) */
  choice?: string;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');
/** A file-name piece: lower-case words joined by dashes (the capture's own `slug`, capture-model.ts, without its import). */
const fileSlug = (s: string): string => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'slide';
/** The target id of a picture: a letter, then the stop, the beat and (at the end of a procedure's step) the step, then the talk, within targets.ts' 64 plain characters. */
export const targetId = (deck: string, stop: number, beat: number, step: number | null = null): string =>
  `s${stop}b${beat}${step === null ? '' : `p${step + 1}`}-${deck.toLowerCase().replace(/[^a-z0-9_-]+/g, '-')}`.slice(0, 63);

/** The pictures a request takes. With a `pick` (Random 5, ticked slides, a request) each picked slide is taken once, on its LAST beat (the end state a person is left on, as the walk's
 *  jump does: capture-jump.ts); with none, every slide of the talks is taken on every beat, and so are the talk's title and check stops (the walk took those too: a picked
 *  one only when the pick names it). `folder(deck)` is the talk's folder name (capture-pick.ts deckFolder). */
export function planFast(decks: readonly FastDeck[], pick: ReadonlySet<string> | null, folder: (deck: string) => string): FastItem[] {
  const out: FastItem[] = [];
  for (const d of decks) {
    d.stops.forEach((s0, stop) => {
      // (a title or a check stop has no slide: its id is its kind, and it is asked for as an `edge` of the talk)
      const edge = s0.kind === 'slide' ? undefined : s0.kind;
      const s: FastStop = edge ? { ...s0, slideId: edge, beats: 1 } : s0;
      if (!s.slideId) return;
      if (pick && !pick.has(`${d.id}:${stop}`)) return;
      // (a picture a stop: its beats, and the end of each of its procedure's steps after the beat they play on; the first of them is `3`, the next `3.2`, `3.3`)
      picturesOf(s.beats, s.proc ?? null, !!pick).forEach(({ beat, step }, sub) => {
        const stepWords = step === null ? '' : `, step ${step + 1} of ${s.proc!.steps}: ${s.proc!.titles[step] ?? ''}`.replace(/: $/, '');
        out.push({
          deck: d.id, deckTitle: d.title, stop, beat, beats: s.beats, slideId: s.slideId!, title: `${s.title}${stepWords}`, step, stepsOf: step === null ? 0 : s.proc!.steps,
          n: sub ? `${stop + 1}.${sub + 1}` : `${stop + 1}`,
          base: `${folder(d.id)}/${pad2(stop + 1)}-${pad2(sub + 1)}-${fileSlug(s.title)}${step === null ? '' : `-step-${step + 1}`}`, id: targetId(d.id, stop, beat, step),
          ...(edge ? { edge } : {}), ...(s.lapse ? { lapse: 'end' as const } : {}),
        });
      });
    });
  }
  return out;
}

export const slideTargetOf = (it: FastItem, look: string): SlideTarget =>
  ({
    kind: 'slide', id: it.id, deck: it.deck, slide: it.slideId, beat: it.beat, ...(it.step === null ? {} : { step: it.step }), hides: [], look, chevrons: false,
    ...(it.dock ? { dock: true } : {}), ...(it.edge ? { edge: it.edge } : {}), ...(it.lapse ? { lapse: it.lapse } : {}),
  });

/** The picture of a time-lapse slide at day 0, taken after its picture of the days done: the slide's first picture (`3`, never `3.2`) is the one it follows, so every slide has one start and
 *  one end whatever its beats, and a picked slide (its last beat only) has both. Null for any other item. */
export const lapseStartOf = (it: FastItem): FastItem | null =>
  it.lapse === 'end' && !it.dock && !it.choice && it.step === null && !it.edge && !it.n.includes('.')
    ? { ...it, lapse: 'start', id: `${it.id.slice(0, 63 - 6)}-start`, base: `${it.base}-start`, n: `${it.n} start`, title: `${it.title}, day 0` }
    : null;
export function extraView(views: readonly string[], expandedOnly: boolean): string | undefined {
  if (views.length !== 2 || (expandedOnly && views[1] === 'tucked')) return undefined;
  return views[1];
}

/** The phone's second view of a picture: the same slide and beat with the cards docked, its own output id and its file named for the view (`04-02-the-first-tap-tucked`). */
export const dockItemOf = (it: FastItem, view: string): FastItem => ({
  ...it, dock: true, view, id: `${it.id.slice(0, 63 - 5)}-dock`, base: `${it.base}-${view}`,
});

/** The snapshot host cannot run on this page (no figure drawn in time, the host would not start): the caller takes the old walk instead and says so. */
export class FastUnavailable extends Error { constructor(why: string) { super(why); this.name = 'FastUnavailable'; } }

/** Why a picture was not taken at all, as the tool names it: no still of these is a true picture (docs/snapshot.md), so they are listed, never photographed. */
export const NOT_A_STILL: readonly string[] = ['unsupported-moving', 'perpetual-motion'];

export interface FastRow {
  file: string; deck: string; stop: number; beat: number; id: string;
  status: 'taken' | 'skipped' | 'failed'; code: string; note: string;
  /** real ms: the snapshot request (reset to the last quiet wait), the screen drawn into the picture, the check after it, and the whole item with its retake */
  prepareMs: number; drawMs: number; verifyMs: number; totalMs: number;
  /** figure draws this item cost, and the request's phases (real ms) */
  draws: number; phases: Record<string, number>; tries: number;
  /** the page's own work while the request ran, real ms by part (the clock's frames: engine, tween, camera, tags, and the labels' layer and solve; `frames` counts them) */
  frames: Record<string, number>;
  /** the picture's own parts, real ms: state record, GPU draw, read back, the cards' layout read, pictures loaded, the original paint, thumbnail, encode (filled in when the encoder ends) */
  shot: Record<string, number>;
  /** the host's own log of the last try, a line each with the ms since the request began: what it waited on and for how long (log.txt in the zip) */
  log: string[];
  /** the control this picture was taken after pressing (a choice picture); absent on a slide's own picture */
  choice?: string;
  /** what this picture cost to reach: another talk, another slide of the talk, another panel of the slide; absent on a row that never reached the page */
  op?: Op;
  /** what the picture's one deadline was charged for, real ms by unfinished dependency (deadline.ts): kept for a picture that was taken as well as for one that failed */
  waits?: Wait[];
  /** a picture that WAS taken, but only after a failed try or a long wait: a failure of speed, counted apart from the clean ones (perfOf) */
  perf?: PerfFailure;
}
export interface Wait { dep: string; kind: string; ms: number; detail: string }
/** A taken picture that took a retake or a long wait. `retake`: the first try failed (a timeout, a check) and a later one passed; `wait`: no try failed, but one wait on a dependency
 * ran this long. `ms`: the time it cost. */
export interface PerfFailure { kind: 'retake' | 'wait'; ms: number; tries: number; dep: string; why: string }

/** The longest one wait on one dependency may take before a picture that passed is still counted a performance failure: the owner's worst-capture target (13 Dec: under 1,000 ms). */
export const SLOW_WAIT_MS = 1000;
/** The failure codes after which a picture is NOT taken again: its one deadline is spent on a dependency that has not come, a second try would wait on the same thing with nothing to wait with. */
export const NOT_RETAKEN: readonly string[] = ['deadline'];

/** Whether a picture that was taken is a performance failure, and why: it needed a retake (`lostMs` is what the failed tries cost, `failedWhy` the first one's reason), or one dependency held it for
 *  SLOW_WAIT_MS or more. A retake names the dependency the failed try waited on when its reason names one. Pure. */
export function perfOf(taken: boolean, tries: number, lostMs: number, failedWhy: string, waits: readonly Wait[]): PerfFailure | undefined {
  if (!taken) return undefined;
  const top = [...waits].filter((w) => !w.dep.endsWith('(not counted)')).sort((a, b) => b.ms - a.ms)[0];
  if (tries > 1) return { kind: 'retake', ms: r1(lostMs), tries, dep: top?.dep ?? '', why: failedWhy };
  if (top && top.ms >= SLOW_WAIT_MS) return { kind: 'wait', ms: top.ms, tries, dep: top.dep, why: `waited ${top.ms} ms on ${top.dep}${top.detail ? ` (${top.detail})` : ''}` };
  return undefined;
}

export interface FastApi {
  prepare(target: AnyTarget): Promise<Ticket>;
  /** the held request goes on after a step on the page, with a new ticket of the state it ends on (coordinator.again); absent on an older page: no choice pictures */
  again?(ticket: Ticket, step: (r: Req) => Promise<void>): Promise<Ticket>;
  /** a step on the held page with no new picture (coordinator.act) */
  act?(ticket: Ticket, step: (r: Req) => Promise<void>): Promise<void>;
  verify(ticket: Ticket): Verdict;
  release(ticket: Ticket): void;
  stats(): Stats;
  trace(): string[];
  /** a picture begins, and ends: its tries, and the presses of its choices, share one deadline for what they wait on (snapshot/deadline.ts); absent on a page without it */
  beginPicture?(id: string): void;
  endPicture?(): void;
  /** what the picture in hand has waited on so far, by unfinished dependency */
  waits?(): Wait[];
}

/** What the page says about one control of the slide's cards (capture-choices.ts): the name its file carries, whether it is the one standing on, whether it opens a panel that is closed again. */
export interface ChoiceRef { name: string; on: boolean; opener: boolean }
/** A press the page makes on one control, as a step of the held request. `outcome` is read after it ran: pressed, gone (the control left before it was pressed), or opened-card (the press opened
 *  another card: the step undid it itself, and no more is pressed on this slide). */
export interface ChoiceStep {
  run(r: Req): Promise<void>; outcome(): 'pressed' | 'gone' | 'opened-card';
  /** what is wrong with the page's answer to the press (a question's feedback against the authored answer): '' when it agrees, or the control is no answer */
  problem?(): string;
}
export interface ChoiceHooks {
  /** the controls standing on the slide now */
  list(): ChoiceRef[];
  /** the step that presses `name` and waits for the page to take it in */
  press(name: string): ChoiceStep;
  /** the step that puts every control back as `was` lists it, and closes what a press opened */
  restore(was: readonly ChoiceRef[]): (r: Req) => Promise<void>;
}

/** What a slide's choices come to: the names to press, in the page's order (every control that is not the one standing on, at most CHOICE_MAX), and the group's signature (a group is pressed once
 *  per stop and view, whichever beat of the stop it first stands on: the capture's rule since Sites and causes 9). */
export function choicePlan(list: readonly ChoiceRef[], max = CHOICE_MAX): { names: string[]; sig: string } {
  return { names: list.filter((c) => !c.on).map((c) => c.name).slice(0, max), sig: list.map((c) => c.name).join('/') };
}
/** A hash of a picture's bytes, to tell two pictures that are the same bytes (two FNV-1a runs with their own seeds, and the length). */
export function bytesHash(b: Uint8Array): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0xdeadbeef;
  for (let i = 0; i < b.length; i++) { const c = b[i]!; h1 = Math.imul(h1 ^ c, 0x01000193); h2 = Math.imul(h2 ^ c ^ (i & 255), 0x85ebca6b); }
  return `${b.length}-${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}`;
}
/** The slide's own picture and its choice pictures in one group: the file name without its `-choiceNN-<button>` tail. */
export const slideFileOf = (file: string): string => file.replace(/-choice\d\d-.*$/, '');
/** A press that changed nothing the picture shows is a failure of the audit, not a picture: every choice picture is compared with its slide's own picture and with the other choices of the slide, by
 *  the hash of the bytes the page encoded. A choice that is byte-identical to another picture of its slide is marked failed (`identical-picture`), naming the picture it equals. Mutates the rows;
 *  returns the notes to print. `hashOf(file)` is the hash of a picture's bytes, or undefined when it has none (not taken, not encoded). */
export function markIdentical(rows: FastRow[], hashOf: (file: string) => string | undefined): string[] {
  const notes: string[] = [], groups = new Map<string, FastRow[]>();
  for (const r of rows) {
    // (only rows that have a picture: taken, or kept as the evidence of a wrong answer)
    if (r.status !== 'taken' && r.code !== 'wrong-feedback' && r.code !== 'identical-picture') continue;
    const k = slideFileOf(r.file);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const seen = new Map<string, FastRow>();
    // (the slide's own picture first, then the choices in the order they were pressed)
    for (const r of [...g].sort((a, b) => Number(!!a.choice) - Number(!!b.choice))) {
      const h = hashOf(r.file);
      if (!h) continue;
      const same = seen.get(h);
      if (same && r.choice) {
        const first = r.status;
        r.status = 'failed'; if (r.code !== 'wrong-feedback') r.code = 'identical-picture';
        const eq = same.choice ? `the picture after pressing "${same.choice}"` : 'the slide\'s own picture';
        const why = first === 'taken' ? 'the press changed nothing that is drawn, or did not reach the slide' : first;
        r.note = `${r.note ? `${r.note}; ` : ''}the picture after pressing "${r.choice}" is byte-identical to ${eq} (${why})`;
        notes.push(`${r.file}: AUDIT FAILURE, ${r.note}`);
      } else if (!same) seen.set(h, r);
    }
  }
  return notes;
}
/** The picture after pressing the i-th choice of a slide: the slide's own file name and number, then `-choiceNN-<the button>` (the walk's name for it, capture-all.ts). */
export const choiceItem = (it: FastItem, i: number, name: string): FastItem =>
  ({ ...it, choice: name, base: `${it.base}-choice${pad2(i + 1)}-${name}`, id: `${it.id.slice(0, 56)}-c${i + 1}`, n: `${it.n} choice ${i + 1}` });
export interface FastDeps<S> {
  api: FastApi;
  /** real milliseconds (clock.nowReal) */
  now(): number;
  /** the screen drawn and its encoding started, while the page stands still; null when it could not be drawn */
  shoot(item: FastItem): Promise<S | null>;
  stop(): boolean;
  status(s: string): void;
  progress(done: number, total: number): void;
  /** a picture the page vouched for before and after it was drawn */
  taken(item: FastItem, shot: S, ticket: Ticket, row: FastRow): void;
  look: string;
  /** retakes of a picture that failed (default 1) */
  retakes?: number;
  /** the page's own work by clock part, summed over the item (createCostMeter): begin at its start, end at its finish */
  meter?: { begin(): void; end(): Record<string, number> };
  /** the picture's parts in real ms (the draw's own timing) */
  shotMs?(shot: S): Record<string, number>;
  /** what the picture is waiting on now (the progress panel, capture-progress-ui.ts): told as each step begins, never waited for; `i` counts in this list */
  phase?(phase: Phase, item: FastItem, i: number, of: number): void;
  /** the item ended, taken or not, with its row (the progress panel's counts and per-slide time) */
  row?(row: FastRow, item: FastItem, i: number, of: number): void;
  /** called for a picture taken and checked, while its ticket is still held: more pictures of the same slide to take right after it (the phone's second view). Each is run as an item of its own
   *  (its own request, check and retake) and may itself be asked about; the progress total grows by them. */
  extra?(item: FastItem, shot: S): readonly FastItem[];
  /** the slide's buttons: with these (and an api that can go on from a ticket) every control a slide's cards offer is pressed after the slide's own picture and its result taken (takeChoices) */
  choices?: ChoiceHooks;
  /** a choice picture failed or the slide's choices could not all be pressed: said once, in the zip's README */
  note?(text: string): void;
}

const codeOf = (e: unknown): string => (e && typeof e === 'object' && typeof (e as { code?: unknown }).code === 'string' ? (e as { code: string }).code : 'failed');
const messageOf = (e: unknown): string => String((e as Error)?.message ?? e);
const r1 = (v: number): number => Math.round(v * 10) / 10;
/** A request's phases and the parts of them (`model.pin`, host-lib.ts lap), one record: the row and the timing log read both by name. */
export const phasesOf = (s: Stats): Record<string, number> => ({ ...s.phases, ...(s.laps ?? {}) });

/** The slide's choice pictures, taken inside the request that holds the slide (the slide is not opened again): each control that is not the one standing on is pressed,
 *  the page brought to rest on its result (the same settle, commit and quiet passes as the slide's own picture, `again`), the picture drawn and checked, and the controls
 *  put back as they stood so the next beat and the next slide start from the slide as it arrived. A press that opens another card is undone and ends the choices of the
 *  slide. Returns the rows it made; never throws: a request that was lost ends the choices with a note. */
async function takeChoices<S>(it: FastItem, ticket: Ticket, d: FastDeps<S>, seen: Set<string>, retakes: number): Promise<FastRow[]> {
  const hooks = d.choices, again = d.api.again?.bind(d.api);
  if (!hooks || !again) return [];
  const list0 = hooks.list(), plan = choicePlan(list0), sig = `${it.deck}|${it.stop}|${it.view ?? ''}|${plan.sig}`;
  if (!plan.names.length || seen.has(sig)) return [];
  seen.add(sig);
  const out: FastRow[] = [];
  let cur = ticket, pressedAny = false, lost = false;
  for (let i = 0; i < plan.names.length && !lost; i++) {
    if (d.stop()) break;
    const nm = plan.names[i]!, ci = choiceItem(it, i, nm), t0 = d.now();
    const row: FastRow = {
      file: ci.base, deck: it.deck, stop: it.stop, beat: it.beat, id: ci.id, status: 'failed', code: '', note: '',
      prepareMs: 0, drawMs: 0, verifyMs: 0, totalMs: 0, draws: 0, phases: {}, tries: 0, frames: {}, shot: {}, log: [], choice: nm, op: 'panel',
    };
    const draws0 = d.api.stats().draws;
    d.meter?.begin();
    d.api.beginPicture?.(ci.id);   // (a choice picture has its own deadline: the slide's was spent on the slide)
    d.phase?.('settle', ci, 0, plan.names.length);
    const press = hooks.press(nm);
    let step = press.run, lastP0 = 0, lostMs = 0, firstWhy = '';
    for (let tries = 1; tries <= 1 + retakes && row.status !== 'taken' && !NOT_RETAKEN.includes(row.code); tries++) {
      row.tries = tries;
      const p0 = d.now();
      if (tries > 1) { lostMs += p0 - lastP0; firstWhy ||= `(${row.code}): ${row.note.split(' | ')[0]}`; }
      lastP0 = p0;
      try { cur = await again(cur, step); } catch (e) {
        // (the request is let go of when a step or its passes fail: nothing more can be pressed on this slide)
        row.log = d.api.trace(); row.prepareMs = r1(d.now() - p0); row.code = codeOf(e); row.note = `${messageOf(e)} | ${d.api.trace().slice(-4).join(' | ')}`; lost = true; break;
      }
      row.log = d.api.trace(); row.prepareMs = r1(d.now() - p0); row.phases = phasesOf(d.api.stats());
      step = async () => {};   // (a retake is the same state, drawn again: nothing more is pressed)
      const outcome = press.outcome();
      if (outcome === 'gone') { row.status = 'skipped'; row.code = 'choice-gone'; row.note = `the control "${nm}" was no longer on the slide when it was to be pressed`; break; }
      if (outcome === 'opened-card') {
        row.status = 'skipped'; row.code = 'choice-opens-card';
        row.note = `pressing "${nm}" changed which cards stand (it opened another card); put back, and no more choices on this slide`; lost = false; i = plan.names.length; break;
      }
      pressedAny = true;
      try {
        const w0 = d.now();
        d.phase?.('picture', ci, 0, plan.names.length);
        const shot = await d.shoot(ci);
        row.drawMs = r1(d.now() - w0);
        if (!shot) { row.code = 'not-drawn'; row.note = 'the page could not be drawn'; continue; }
        row.shot = d.shotMs?.(shot) ?? {};
        d.phase?.('check', ci, 0, plan.names.length);
        const v0 = d.now(), v = d.api.verify(cur);
        row.verifyMs = r1(d.now() - v0);
        if (!v.valid) { row.code = 'changed-while-drawn'; row.note = v.reasons.join('; '); continue; }
        row.status = 'taken'; row.code = ''; row.note = '';
        row.totalMs = r1(d.now() - t0); row.draws = d.api.stats().draws - draws0;
        row.waits = d.api.waits?.() ?? [];
        row.perf = perfOf(true, tries, lostMs, firstWhy, row.waits);
        d.taken(ci, shot, cur, row);
      } catch (e) { row.code = codeOf(e); row.note = messageOf(e); }
    }
    row.totalMs = r1(d.now() - t0); row.draws = d.api.stats().draws - draws0; row.frames = d.meter?.end() ?? {};
    // (the page's answer to the press against what the slide authored: the picture is kept as the evidence, and the audit fails)
    const wrong = row.status === 'taken' ? press.problem?.() ?? '' : '';
    if (wrong) { row.status = 'failed'; row.code = 'wrong-feedback'; row.note = wrong; }
    out.push(row);
    if (row.code === 'wrong-feedback') d.note?.(`${it.deckTitle} ${it.n}: AUDIT FAILURE after pressing "${nm}": ${row.note}`);
    else if (row.status === 'failed') d.note?.(`${it.deckTitle} ${it.n}: the picture after pressing "${nm}" FAILED (${row.code}): ${row.note.split(' | ')[0]}; retake it`);
    else if (row.status === 'skipped' && row.code === 'choice-opens-card') d.note?.(`${it.deckTitle} ${it.n}: ${row.note}`);
  }
  // (put back, with no picture: a toggle pressed on stays on for the next beat otherwise)
  if (pressedAny && !lost && d.api.act) {
    const r0 = d.now();
    try { await d.api.act(cur, hooks.restore(list0)); } catch (e) {
      // (what the page was doing when it gave up: the last lines of its log say which wait it was in)
      d.note?.(`${it.deckTitle} ${it.n}: the controls could not be put back after the choices (${codeOf(e)}: ${messageOf(e).split(' | ')[0]}) | ${d.api.trace().slice(-5).join(' | ')}`);
    }
    // (the time of putting back is no picture's own, and 4 x 30 s of it was 122 s of a 200 s run that no row showed, 13 Dec: it is put on the slide's last picture, in its total and in a column)
    const last = out[out.length - 1];
    if (last) { const ms = r1(d.now() - r0); last.phases = { ...last.phases, restore: ms }; last.totalMs = r1(last.totalMs + ms); }
  }
  return out;
}

/** Each item through the snapshot host: prepare (the page reaches the slide and draws the figure once), the screen drawn into the picture, then verify (no figure draw, no move since). A picture
 *  that did not pass is taken again, at most `retakes` times; a slide that is no still is listed as skipped. With `choices` the slide's own picture is followed by one for each of its buttons, taken
 *  in the same held request (takeChoices). A stop ends the run between items. */
export async function runFast<S>(items: readonly FastItem[], d: FastDeps<S>): Promise<{ rows: FastRow[]; stopped: boolean }> {
  const rows: FastRow[] = [], retakes = d.retakes ?? 1, seenChoices = new Set<string>();
  // (the items to take; a picture's follow-ups, `extra`, are put in right after it, so the slide is still the one the page holds)
  const queue: FastItem[] = [...items];
  let stopped = false;
  for (let i = 0; i < queue.length; i++) {
    if (d.stop()) { stopped = true; break; }
    const it = queue[i]!;
    let later: readonly FastItem[] = [];
    d.status(`${i + 1} of ${queue.length}: ${it.deckTitle} ${it.n}${it.view ? ` ${it.view}` : ''} “${it.title}”`);
    const t0 = d.now(), draws0 = d.api.stats().draws;
    const row: FastRow = {
      file: it.base, deck: it.deck, stop: it.stop, beat: it.beat, id: it.id, status: 'failed', code: '', note: '',
      prepareMs: 0, drawMs: 0, verifyMs: 0, totalMs: 0, draws: 0, phases: {}, tries: 0, frames: {}, shot: {}, log: [],
    };
    d.meter?.begin();
    d.api.beginPicture?.(it.id);   // (one deadline for the picture's tries: a retake does not begin its patience again)
    // (a try that failed and was taken again: what it was, how long it took and its own log, kept in the row;
    //  Albumin 9.1 read 13.3 s on the 12 Dec iPhone run with 1.9 s in its phases, and the log held only the last try)
    const failed: string[] = [];
    let lastStart = d.now(), held: Ticket | null = null, lostMs = 0;
    for (let tries = 1; tries <= 1 + retakes && row.status !== 'taken' && row.status !== 'skipped' && !NOT_RETAKEN.includes(row.code); tries++) {
      row.tries = tries;
      let ticket: Ticket;
      const p0 = d.now();
      if (tries > 1) { lostMs += p0 - lastStart; failed.push(`try ${tries - 1} failed after ${r1(p0 - lastStart)} ms (${row.code}): ${row.note.split(' | ')[0]}`, ...row.log.map((l) => `    ${l}`)); }
      lastStart = p0;
      d.phase?.('model', it, i, queue.length);
      try { ticket = await d.api.prepare(slideTargetOf(it, d.look)); } catch (e) {
        row.log = d.api.trace();
        row.prepareMs = r1(d.now() - p0); row.code = codeOf(e); row.note = messageOf(e);
        if (NOT_A_STILL.includes(row.code)) row.status = 'skipped';
        else row.note += ` | ${d.api.trace().slice(-4).join(' | ')}`;
        continue;
      }
      row.log = d.api.trace();
      row.prepareMs = r1(d.now() - p0); row.phases = phasesOf(d.api.stats());
      let keep = false;
      try {
        const w0 = d.now();
        d.phase?.('picture', it, i, queue.length);
        const shot = await d.shoot(it);
        row.drawMs = r1(d.now() - w0);
        if (shot) row.shot = d.shotMs?.(shot) ?? {};
        if (!shot) { row.code = 'not-drawn'; row.note = 'the page could not be drawn'; continue; }
        d.phase?.('check', it, i, queue.length);
        const v0 = d.now(), v = d.api.verify(ticket);
        row.verifyMs = r1(d.now() - v0);
        if (!v.valid) { row.code = 'changed-while-drawn'; row.note = v.reasons.join('; '); continue; }
        row.status = 'taken'; row.code = ''; row.note = failed.length ? `taken again after: ${failed[0]}` : '';
        if (failed.length) row.log = [...failed, '--- the try that was taken ---', ...row.log];
        row.totalMs = r1(d.now() - t0); row.draws = d.api.stats().draws - draws0;
        // (a picture taken after a timeout is not a clean one: counted apart as a performance failure, with what it waited on, perfOf)
        row.waits = d.api.waits?.() ?? [];
        row.perf = perfOf(true, tries, lostMs, failed[0]?.replace(/^try \d+ failed after [\d.]+ ms /, '') ?? '', row.waits);
        d.taken(it, shot, ticket, row);
        // (read while the page still stands on the slide: what else this slide shows, such as the phone's other view)
        try { later = d.extra?.(it, shot) ?? []; } catch { later = []; }
        // (the page is held for the slide's choices, which run once this item's own numbers are final: the slide's time is its own)
        keep = !!d.choices && !!d.api.again; if (keep) held = ticket;
      } finally { if (!keep) d.api.release(ticket); }
    }
    // (both tries failed: the first try's log is kept whole in front of the last one's, the full history of the slide)
    if (row.status === 'failed' && failed.length) row.log = [...failed, '--- the last try ---', ...row.log];
    if (row.status !== 'taken') row.waits = d.api.waits?.() ?? [];
    row.totalMs = r1(d.now() - t0); row.draws = d.api.stats().draws - draws0;
    row.frames = d.meter?.end() ?? {};
    rows.push(row);
    row.op = opOf(rows.length > 1 ? rows[rows.length - 2]! : null, row);
    if (later.length && row.status === 'taken') queue.splice(i + 1, 0, ...later);
    d.row?.(row, it, i, queue.length);
    if (held) {
      try { rows.push(...await takeChoices(it, held, d, seenChoices, retakes)); } finally { d.api.release(held); }
    }
    d.api.endPicture?.();
    d.progress(i + 1, queue.length);
  }
  return { rows, stopped };
}

const median = (v: number[]): number => { if (!v.length) return 0; const s2 = [...v].sort((a, b) => a - b), m = s2.length >> 1; return s2.length % 2 ? s2[m]! : (s2[m - 1]! + s2[m]!) / 2; };
const pct = (v: number[], p: number): number => { if (!v.length) return 0; const s2 = [...v].sort((a, b) => a - b); return s2[Math.min(s2.length - 1, Math.ceil(p * s2.length) - 1)]!; };

/** The cost meter the page plugs into the clock as its ledger (clock.setLedger): every frame's own work by part, summed between `begin` and `end`, in REAL ms (a frame's system times are page
 *  time, which runs at the clock's scale during a request; the labels' own laps are real already). Pure: the clock's numbers in, totals out. */
export function createCostMeter(scale: () => number): Ledger & { begin(): void; end(): Record<string, number> } {
  let on = false, acc: Record<string, number> = {};
  const add = (k: string, v: number): void => { acc[k] = (acc[k] ?? 0) + v; };
  return {
    frame(_n, _at, _ms, phases, cost) {
      if (!on) return;
      const k = Math.max(1, scale());
      for (const p of ['engine', 'tween', 'camera', 'render', 'tags']) add(p, (phases[p] ?? 0) / k);
      add('label_layer', (cost.get('tags: LabelLayer') ?? 0) / k);
      add('label_solve', cost.get('tags: LabelLayer solve') ?? 0);
      add('frames', 1);
    },
    rows: () => [],
    get counted() { return 0; },
    get overOwn() { return 0; },
    reset() { acc = {}; },
    begin() { acc = {}; on = true; },
    end() { on = false; const out: Record<string, number> = {}; for (const [k, v] of Object.entries(acc)) out[k] = Math.round(v * 10) / 10; acc = {}; return out; },
  };
}

/** The log's columns, in order: one place for the CSV's header and the summary's rows. `ms` ones are summarised; the rest are labels. */
const PH = (p: string) => (r: FastRow): number | string => r.phases[p] ?? '';
const FR = (p: string) => (r: FastRow): number | string => r.frames[p] ?? '';
const SH = (p: string) => (r: FastRow): number | string => r.shot[p] ?? '';
/** The parts of the model and settle phases, in the order they run (the laps the host keeps, host-slide.ts and host.ts): the timing log has a column for each, empty when a request never ran it. */
export const LAP_COLUMNS: readonly string[] = [
  'model.find', 'model.open', 'model.apply', 'model.walk', 'model.pin', 'model.pin_worker', 'model.pin_frame', 'model.still', 'model.beats', 'model.step', 'model.repin',
  'settle.still', 'settle.layout', 'settle.labels',
];
const NAMED = ['state', 'read', 'masks', 'paint', 'draw', 'readback', 'thumb', 'pre', 'alloc', 'take_other', 'enc_start'];
export const COLUMNS: readonly { name: string; get: (r: FastRow) => number | string; ms: boolean }[] = [
  { name: 'file', get: (r) => r.file, ms: false }, { name: 'deck', get: (r) => r.deck, ms: false }, { name: 'stop', get: (r) => r.stop, ms: false },
  { name: 'beat', get: (r) => r.beat, ms: false }, { name: 'choice', get: (r) => r.choice ?? '', ms: false }, { name: 'op', get: (r) => r.op ?? '', ms: false },
  { name: 'status', get: (r) => r.status, ms: false }, { name: 'code', get: (r) => r.code, ms: false },
  { name: 'total_ms', get: (r) => r.totalMs, ms: true },
  // the state set up: the request (reset, model, ui, settle, commit, quiet), and the page's own frames in it
  { name: 'setup_ms', get: (r) => r.prepareMs, ms: true },
  { name: 'reset_ms', get: PH('reset'), ms: true }, { name: 'model_ms', get: PH('model'), ms: true }, { name: 'ui_ms', get: PH('ui'), ms: true },
  { name: 'settle_ms', get: PH('settle'), ms: true }, { name: 'commit_ms', get: PH('commit'), ms: true }, { name: 'quiet_ms', get: PH('quiet'), ms: true },
  // (putting the slide's controls back after its choice pictures, on the slide's last picture: not a phase of any request)
  { name: 'restore_ms', get: PH('restore'), ms: true },
  // (the parts of the model and settle phases, `model_pin_ms` and the rest: where the setup's time went, in the order the host runs them)
  ...LAP_COLUMNS.map((n) => ({ name: `${n.replace('.', '_')}_ms`, get: PH(n), ms: true })),
  { name: 'label_solve_ms', get: FR('label_solve'), ms: true }, { name: 'label_layer_ms', get: FR('label_layer'), ms: true },
  { name: 'engine_ms', get: FR('engine'), ms: true }, { name: 'tween_ms', get: FR('tween'), ms: true },
  { name: 'camera_ms', get: FR('camera'), ms: true }, { name: 'tags_ms', get: FR('tags'), ms: true },
  { name: 'frames', get: FR('frames'), ms: false },
  // the picture: the card layout read, pictures loaded, the original paint, the figure's GPU draw and its read back, the thumbnail, the encoder
  { name: 'picture_ms', get: (r) => r.drawMs, ms: true },
  { name: 'state_ms', get: SH('state'), ms: true }, { name: 'card_read_ms', get: SH('read'), ms: true },
  { name: 'masks_ms', get: SH('masks'), ms: true }, { name: 'paint_ms', get: SH('paint'), ms: true },
  { name: 'gpu_draw_ms', get: SH('draw'), ms: true }, { name: 'readback_ms', get: SH('readback'), ms: true },
  { name: 'pre_ms', get: SH('pre'), ms: true }, { name: 'alloc_ms', get: SH('alloc'), ms: true }, { name: 'take_other_ms', get: SH('take_other'), ms: true },
  { name: 'enc_start_ms', get: SH('enc_start'), ms: true },
  { name: 'thumb_ms', get: SH('thumb'), ms: true }, { name: 'encode_ms', get: SH('encode'), ms: true },
  // (picture_ms less every part above: what no lap names, the shot's own call overhead, the awaits between laps)
  {
    name: 'unnamed_ms', ms: true,
    get: (r) => Math.round((r.drawMs - NAMED.reduce((a, k) => a + (r.shot[k] ?? 0), 0)) * 10) / 10,
  },
  { name: 'verify_ms', get: (r) => r.verifyMs, ms: true },
  { name: 'figure_draws', get: (r) => r.draws, ms: false }, { name: 'tries', get: (r) => r.tries, ms: false },
  // (what the picture's one deadline was charged: the real ms it waited on data that had not come, a camera or the rest, and what it was; a taken picture with a `perf` is a performance failure)
  { name: 'waited_ms', get: (r) => waitedMs(r), ms: true }, { name: 'perf', get: (r) => r.perf?.kind ?? '', ms: false }, { name: 'waited_on', get: (r) => waitedOn(r), ms: false },
  { name: 'note', get: (r) => r.note, ms: false },
];

/** The real ms a picture's deadline was charged (the waits that count against it, not those only named). */
export const waitedMs = (r: FastRow): number => r1((r.waits ?? []).filter((w) => !w.dep.endsWith('(not counted)')).reduce((a, w) => a + w.ms, 0));
/** The dependency a picture waited longest on, with its time: `a chart's numbers (…), behind the deck's states 14123.4`. */
export const waitedOn = (r: FastRow): string => {
  const top = [...(r.waits ?? [])].filter((w) => !w.dep.endsWith('(not counted)')).sort((a, b) => b.ms - a.ms)[0];
  return top ? `${top.dep} ${top.ms}` : '';
};
const cell = (s2: string): string => (/[",\n]/.test(s2) ? `"${s2.replace(/"/g, '""')}"` : s2);
/** The per-slide log, one line a picture: what was asked, how it ended, and the real milliseconds of each step. */
export function timingCsv(rows: readonly FastRow[]): string {
  const lines = rows.map((r) => COLUMNS.map((c) => cell(String(c.get(r)))).join(','));
  return [COLUMNS.map((c) => c.name).join(','), ...lines].join('\n') + '\n';
}

/** What the pictures cost, by what it took to reach them (real ms of each taken picture): one number for all of them mixed a 600 ms talk opening with a 200 ms panel change. */
export interface OpStat { op: Op; n: number; medianMs: number; p95Ms: number; meanMs: number }
export function opStats(rows: readonly FastRow[]): OpStat[] {
  const r1x = (v: number): number => Math.round(v * 10) / 10;
  return OPS.map((op) => {
    const t = rows.filter((r) => r.status === 'taken' && r.op === op).map((r) => r.totalMs);
    return { op, n: t.length, medianMs: r1x(median(t)), p95Ms: r1x(pct(t, 0.95)), meanMs: t.length ? r1x(t.reduce((a, b) => a + b, 0) / t.length) : 0 };
  });
}
/** The lines the README and the timing summary print for them. */
export function opLines(rows: readonly FastRow[]): string[] {
  return ['By what the picture cost to reach (taken pictures, real ms):',
    ...opStats(rows).map((s) => `  ${OP_WORDS[s.op].padEnd(38)} ${s.n ? `${s.n} pictures, median ${s.medianMs} ms, p95 ${s.p95Ms} ms, mean ${s.meanMs} ms` : 'none'}`)];
}

/** The numbers the README and the report state: counts, and the timed milliseconds per picture taken. */
export interface TimingSummary { taken: number; skipped: number; failed: number; totalMs: number; medianMs: number; p90Ms: number; meanPrepareMs: number; meanDrawMs: number }
export function timingSummary(rows: readonly FastRow[]): TimingSummary {
  const ok = rows.filter((r) => r.status === 'taken'), t = ok.map((r) => r.totalMs);
  const mean = (f: (r: FastRow) => number): number => (ok.length ? Math.round(ok.reduce((a, r) => a + f(r), 0) / ok.length) : 0);
  return {
    taken: ok.length, skipped: rows.filter((r) => r.status === 'skipped').length, failed: rows.filter((r) => r.status === 'failed').length,
    totalMs: Math.round(rows.reduce((a, r) => a + r.totalMs, 0)), medianMs: Math.round(median(t)), p90Ms: Math.round(pct(t, 0.9)),
    meanPrepareMs: mean((r) => r.prepareMs), meanDrawMs: mean((r) => r.drawMs),
  };
}

/** A failed row whose picture is still in the zip, kept as the evidence of the failure (a wrong answer's card, a press that changed nothing drawn). */
const keptAsEvidence = (r: FastRow): boolean => r.status === 'failed' && (r.code === 'wrong-feedback' || r.code === 'identical-picture');
/** What the run's rows add up to, so a count on screen, in the README and in the report is one set of numbers: `taken` pictures that passed their checks, `kept` more that are in the zip
 *  as the evidence of a failed check, `skipped` slides not taken at all (no still of them is true: a moving figure), `failedNone` slides that failed with no picture.
 *  The zip holds `taken + kept` pictures. */
export interface PictureCounts { taken: number; kept: number; skipped: number; failedNone: number }
export function pictureCounts(rows: readonly FastRow[]): PictureCounts {
  return {
    taken: rows.filter((r) => r.status === 'taken').length, kept: rows.filter(keptAsEvidence).length, skipped: rows.filter((r) => r.status === 'skipped').length,
    failedNone: rows.filter((r) => r.status === 'failed' && !keptAsEvidence(r)).length,
  };
}
/** The counts as a sentence, saying only what is not zero: what the run took, and where every other slide went. */
export function countsWords(c: PictureCounts): string {
  const more = [
    c.kept ? `${c.kept} more are in the zip as the evidence of a failed check` : '', c.failedNone ? `${c.failedNone} failed with no picture` : '',
    c.skipped ? `${c.skipped} not taken (no still of them is a true picture)` : '',
  ].filter(Boolean);
  return `${c.taken} pictures taken${more.length ? `; ${more.join('; ')}` : ''}.`;
}

/** The pictures that were taken, but only after a retake or a long wait: failures of speed, counted apart from the clean ones (a picture taken after a 55 s timeout is not a clean run). */
export const perfRows = (rows: readonly FastRow[]): FastRow[] => rows.filter((r) => r.status === 'taken' && r.perf);
/** The pictures the deadline ended: failed, not taken again, with the dependency named in the note. */
export const deadlineRows = (rows: readonly FastRow[]): FastRow[] => rows.filter((r) => r.status === 'failed' && r.code === 'deadline');
const secs1 = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
/** The lines the README and the timing summary print about speed that is not clean: the performance failures (taken, but only after a retake or a long wait), the pictures whose deadline ran out,
 *  and where the waiting went by dependency, so a build that holds no baked numbers is named as that and not as a slow picture. */
export function perfLines(rows: readonly FastRow[]): string[] {
  const perf = perfRows(rows), dead = deadlineRows(rows);
  const out: string[] = [];
  if (!perf.length && !dead.length) out.push(`Performance failures: none (no picture needed a retake, none waited ${SLOW_WAIT_MS} ms or more on one dependency, no deadline ran out).`);
  if (perf.length) {
    const retakes = perf.filter((r) => r.perf!.kind === 'retake'), waits = perf.filter((r) => r.perf!.kind === 'wait');
    const lostBy = (list: FastRow[]): string => secs1(list.reduce((a, r) => a + r.perf!.ms, 0));
    const what = [
      retakes.length ? `a retake (${retakes.length}, ${lostBy(retakes)} lost to the failed tries)` : '',
      waits.length ? `a wait of ${SLOW_WAIT_MS} ms or more on one dependency (${waits.length}, ${lostBy(waits)})` : '',
    ].filter(Boolean).join(' or ');
    out.push(`Performance failures: ${perf.length} picture${perf.length === 1 ? ' was' : 's were'} taken, but only after ${what}. They count as failures of speed, not as clean runs:`);
    for (const r of [...perf].sort((a, b) => b.perf!.ms - a.perf!.ms).slice(0, 25)) {
      const x = r.perf!;
      const how = x.kind === 'retake' ? `taken on try ${x.tries}${x.why ? ` after ${x.why}` : ''}${x.dep ? `; it waited longest on ${x.dep}` : ''}` : x.why;
      out.push(`  ${secs1(x.ms).padStart(8)}  ${r.file}  ${how}`);
    }
    if (perf.length > 25) out.push(`  ... and ${perf.length - 25} more (timing.csv, columns perf and waited_on)`);
  }
  if (dead.length) {
    out.push(`Deadlines: ${dead.length} picture${dead.length === 1 ? '' : 's'} ran out of the one allowance each picture has (and were not taken again):`);
    for (const r of dead.slice(0, 25)) out.push(`  ${r.file}  ${r.note.split(' | ')[0]}`);
  }
  // (where the waiting went: by dependency, over every picture that waited on one)
  const by = new Map<string, { ms: number; n: number }>();
  for (const r of rows) for (const w of r.waits ?? []) { if (w.dep.endsWith('(not counted)')) continue; const e = by.get(w.dep) ?? { ms: 0, n: 0 }; e.ms += w.ms; e.n++; by.set(w.dep, e); }
  const top = [...by].sort((a, b) => b[1].ms - a[1].ms).slice(0, 5);
  const where = top.map(([dep, v]) => `  ${secs1(v.ms).padStart(8)}  ${v.n} picture${v.n === 1 ? '' : 's'}  ${dep}`);
  if (top.length) out.push('Where the waiting went (real time, by what the page was waiting on):', ...where);
  return out;
}

/** The run's own steps, real ms (the page, not a slide): the talks read in, the snapshot host started, the first talk opened and fetched (`warm`), the slides, the contact sheets and files written. */
export type RunSteps = Record<string, number>;
/** The per-run summary: the run's steps, then for every timed column the sum, mean, median, 90th percentile and worst over the pictures taken, then the five slowest and what each spent most on. */
export function timingSummaryText(rows: readonly FastRow[], run: RunSteps, wallMs: number): string {
  const ok = rows.filter((r) => r.status === 'taken'), sum = timingSummary(rows), counts = pictureCounts(rows);
  const f1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1);
  const out = [
    `Timing summary (real ms; every number was measured on this page in this run)`,
    `Pictures: ${sum.taken} taken, ${sum.skipped} not taken (no still of them), ${sum.failed} failed. Wall time ${f1(wallMs)} ms.`,
    `In the zip: ${counts.taken + counts.kept} pictures. ${countsWords(counts)}`,
    ...perfLines(rows),
    ...(rows.some((r) => r.choice) ? [`${rows.filter((r) => r.status === 'taken' && r.choice).length} of the pictures taken are of a slide after pressing a button (-choiceNN- files).`] : []), '',
    'Run steps:', ...Object.entries(run).map(([k, v]) => `  ${k.padEnd(22)} ${f1(v).padStart(10)}`), '',
    `Per picture taken (${ok.length}):`, `  ${'step'.padEnd(18)} ${'sum'.padStart(10)} ${'mean'.padStart(9)} ${'median'.padStart(9)} ${'p90'.padStart(9)} ${'worst'.padStart(9)}`,
  ];
  for (const c of COLUMNS.filter((x) => x.ms)) {
    const v = ok.map((r) => c.get(r)).filter((x): x is number => typeof x === 'number');
    if (!v.length) continue;
    const total = v.reduce((a, b) => a + b, 0);
    out.push(`  ${c.name.padEnd(18)} ${f1(total).padStart(10)} ${f1(total / v.length).padStart(9)} ${f1(median(v)).padStart(9)} ${f1(pct(v, 0.9)).padStart(9)} ${f1(Math.max(...v)).padStart(9)}`);
  }
  out.push('', ...opLines(rows), '');
  out.push('Reading it: total = setup (reset, model, ui, settle, commit, quiet) + picture (state, GPU draw, read back, card read, masks, paint, thumbnail) + verify.',
    'The page\'s frames (engine, tween, camera, tags, label layer and solve) happen inside setup.',
    'encode_ms runs off the main thread while the next slide is reached, so it is not part of total.',
    'model_find to model_repin and settle_still to settle_labels are parts of model_ms and settle_ms',
    '(model_pin_worker and model_pin_frame are parts of model_pin): read them one by one, never add them to the phase.', '');
  const parts = ['reset_ms', 'model_ms', 'ui_ms', 'settle_ms', 'commit_ms', 'quiet_ms', 'card_read_ms', 'masks_ms', 'paint_ms', 'gpu_draw_ms', 'readback_ms'];
  out.push('Slowest pictures:');
  for (const r of [...ok].sort((a, b) => b.totalMs - a.totalMs).slice(0, 5)) {
    const nums = parts.map((p) => [p, COLUMNS.find((c) => c.name === p)!.get(r)] as const);
    const top = nums.filter((x): x is readonly [string, number] => typeof x[1] === 'number').sort((a, b) => b[1] - a[1]).slice(0, 3);
    out.push(`  ${f1(r.totalMs).padStart(9)} ms  ${r.file}  (most in ${top.map(([n, v]) => `${n.replace(/_ms$/, '')} ${f1(v)}`).join(', ')})`);
  }
  return out.join('\n') + '\n';
}
