// A talk's numbers made ready BEFORE its first picture (13 Dec, his iPhone capture of f485b9bd: Landmark trials 14 waited 54.8 s, 86 % of the run's time, on a deck whose states the
// second engine was still
// working out one slide after the other). The capture's loop used to start a talk and take each slide as the page got to it, so a slide's picture was also the wait for its chart, and
// for the chain behind
// it. Here a talk's states and its charts' numbers are asked for and WAITED FOR first, in a step of their own, timed on its own line of the run (`prepare_states`, `prepare_charts`),
// and a picture that
// follows finds them in. What is worked out here is kept by the same keys the cards ask with (curves and courses, the treatment menu, the ladders, the all-patients chart: each `kept`
// or `worked` by its key),
// so a card that mounts later, and a retake of a picture, asks the page for the same work and is given the finished answer: nothing is worked out twice. A baked talk costs next to nothing here.
// Pure of the page: the page hands in the deck's own functions (`PrepareDeps`), so a Node test drives all of it.

/** One piece of chart work a slide asks for: `run` starts it (or finds it kept or baked, and answers null: nothing to wait for). */
export interface PrepJob { kind: 'curve' | 'course' | 'menu' | 'ladders' | 'cohort' | 'buttons'; name: string; run(): Promise<unknown> | null }

export interface PrepareDeps {
  /** real ms */
  now(): number;
  /** calls `fn` once after `ms` of real time; returns the canceller */
  after(ms: number, fn: () => void): () => void;
  stop(): boolean;
  /** the talk read in (its words, its baked file matched with them); false when there is no such ported talk */
  load(id: string): Promise<boolean>;
  /** the slides of the talk and how many of their states are in now */
  progress(id: string): { slides: number; statesIn: number };
  /** the build holds this talk's baked states */
  baked(id: string): boolean;
  /** starts the talk's states (once), resolves when the chain has ended (or at once when baked) */
  ensureStates(id: string): Promise<void>;
  /** the reason the chain failed, or '' */
  failed(id: string): string;
  /** the chart work of the talk's slides, made from the states that are in (called after them) */
  jobs(id: string): PrepJob[];
}

export interface PrepareReport {
  deck: string;
  slides: number; statesIn: number; baked: boolean;
  statesMs: number; chartsMs: number;
  jobs: number; waited: number; failed: number;
  /** what was not finished when the allowance for it ran out, by name */
  unfinished: string[];
  /** why the states failed or did not all come, '' when they did */
  statesProblem: string;
}
export interface PrepareLimits { statesMs: number; chartsMs: number; concurrency: number }
/** The longest each part is waited for (real ms), and how many pieces of chart work run together: the pictures then have their own deadline for what is left. */
export const PREPARE_LIMITS: PrepareLimits = { statesMs: 240000, chartsMs: 120000, concurrency: 4 };

/** Waits for `p`, at most `ms` of real time: resolves true when it ended, false at the limit (the work goes on in its own place; nothing is cancelled). */
function within(p: Promise<unknown>, ms: number, d: PrepareDeps): Promise<boolean> {
  return new Promise((ok) => {
    const cancel = d.after(ms, () => ok(false));
    p.then(() => { cancel(); ok(true); }, () => { cancel(); ok(true); });
  });
}

export async function prepareDeck(id: string, d: PrepareDeps, limits: PrepareLimits = PREPARE_LIMITS): Promise<PrepareReport> {
  const r: PrepareReport = { deck: id, slides: 0, statesIn: 0, baked: false, statesMs: 0, chartsMs: 0, jobs: 0, waited: 0, failed: 0, unfinished: [], statesProblem: '' };
  if (!(await d.load(id))) return r;
  r.baked = d.baked(id);
  // (the deck's states: one chain on the second engine, one slide after the other when the build holds none. Every slide's chart reads them, so nothing else is worth waiting on before they are in)
  const t0 = d.now();
  const chain = d.ensureStates(id), whole = (): boolean => { const q = d.progress(id); return q.slides > 0 && q.statesIn >= q.slides; };
  // (a baked talk's states are in the moment they are asked for; its promise is the tail of the shared queue, which other work may hold: not waited for)
  const done = whole() ? true : await within(chain, limits.statesMs, d);
  const p = d.progress(id);
  r.slides = p.slides; r.statesIn = p.statesIn; r.statesMs = Math.round((d.now() - t0) * 10) / 10;
  const short = !done || (p.slides > 0 && p.statesIn < p.slides);
  r.statesProblem = d.failed(id) || (short ? `${p.statesIn} of ${p.slides} states were in when the allowance of ${Math.round(limits.statesMs / 1000)} s ran out` : '');
  if (d.stop()) return r;
  // (then each slide's charts that are worked out from them, a few together: each is kept by the key its card asks with)
  const t1 = d.now();
  const jobs = d.jobs(id);
  r.jobs = jobs.length;
  const open: Promise<void>[] = [];
  let next = 0;
  const lane = async (): Promise<void> => {
    while (next < jobs.length && !d.stop()) {
      const job = jobs[next++]!;
      let ran: Promise<unknown> | null = null;
      try { ran = job.run(); } catch { r.failed++; continue; }
      if (!ran) continue;
      r.waited++;
      const left = Math.max(1, limits.chartsMs - (d.now() - t1));
      let threw = false;
      const ok = await within(ran.catch(() => { threw = true; }), left, d);
      if (!ok) r.unfinished.push(`${job.kind} ${job.name}`); else if (threw) r.failed++;
    }
  };
  for (let i = 0; i < Math.max(1, limits.concurrency); i++) open.push(lane());
  await Promise.all(open);
  r.chartsMs = Math.round((d.now() - t1) * 10) / 10;
  return r;
}

/** The line the README prints for a talk, plain: where its states and charts came from and what they cost. */
export function prepareLine(r: PrepareReport): string {
  if (!r.slides && !r.jobs) return `${r.deck}: not a ported talk, nothing to prepare`;
  const s = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
  const states = `${r.statesIn} of ${r.slides} states in ${s(r.statesMs)}${r.baked ? ' (baked in this build)' : ' (NOT baked in this build: worked out on this device)'}`;
  const charts = r.jobs ? `, ${r.jobs} chart job${r.jobs === 1 ? '' : 's'} (${r.waited} worked out now, ${r.jobs - r.waited - r.failed} already in, ${r.failed} failed) in ${s(r.chartsMs)}` : '';
  const more = r.unfinished.length > 4 ? ` and ${r.unfinished.length - 4} more` : '';
  const bad = [r.statesProblem, r.unfinished.length ? `not finished: ${r.unfinished.slice(0, 4).join(', ')}${more}` : ''].filter(Boolean);
  return `${r.deck}: ${states}${charts}${bad.length ? `; ${bad.join('; ')}` : ''}`;
}

/** Whether a talk's preparation is a reason to doubt the run's timings: not baked (so it worked its numbers out on the device), or not finished. */
export function prepareDoubt(r: PrepareReport): string {
  const out: string[] = [], sec = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
  if (r.slides && !r.baked) {
    const charts = r.chartsMs > 1000 ? `, ${sec(r.chartsMs)} for its charts` : '';
    out.push(`${r.deck} is not baked in this build, so its numbers were worked out on this device (${sec(r.statesMs)} for its states${charts}): its timings are not a benchmark of baked data`);
  }
  if (r.statesProblem || r.unfinished.length) out.push(`${r.deck}: ${r.statesProblem || `${r.unfinished.length} chart job(s) were not finished when its pictures began`}`);
  return out.join('; ');
}
