// Every live control on every slide must DO something the viewer can see (Mohammad, 26 Nov, Landmark trials 3: "Those buttons change nothing. What's the point?"). Shared by the
// tests/controls-effect-*.test.ts files, each a share of the decks (one file would run for minutes). On the engine host in node, no browser:
//   a compare button that moves the model (a treatment, a responder, a patient, another slide's state) is pressed as the app presses it (ui/talk/variant-state.ts, with the replay a slide that
//     lives days needs), and the state it gives must print a different number on the slide (its words, its tiles, its instrument's readings) than the slide's own; an instrument that draws
//     the model's flows and pressures (a Doppler, a flow chart, a profile) may show it in the flows instead;
//   a what-if slider must do the same at one end of its range at least;
//   a lens row must switch between real lenses, and an instrument row (a Doppler gate, a scope option) between different settings.
// A button whose effect is only drawn on the figure (the fenestrae opening, the jet's place along the stent) names the parameter the figure draws in FIGURE_ONLY, and that parameter must change.
// PENDING lists the controls known to show nothing yet, each with what it waits on; one that starts working must be taken off the list.
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf, sequencer, stepOf, type StepResult } from '../src/decks/hp/numbers.ts';
import { loadSource } from '../src/decks/source.ts';
import { controlsOf, type CompareOpt } from '../src/decks/controls.ts';
import { variantStateOf, sliderOpt, replayOf, changesAction, type Seq, type Replay } from '../src/ui/talk/variant-state.ts';
import { TILE } from '../src/ui/charts/tiles.generated.ts';
import { valueText, tokensOf } from '../src/ui/text/tokens.ts';
import { tilesAt } from '../src/ui/cards/tile-model.ts';
import { LENS_IDS } from '../src/scene/lenses/model.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';
import { fnv } from '../src/ui/charts/baked/key.ts';
import { memoAsync } from './disk-memo.ts';

type Fp = Record<string, unknown> & { at?: { P?: ArrayLike<number>; Q?: ArrayLike<number> } };

/** Buttons and sliders whose whole effect is drawn on the figure, not printed: `deck/slide` → the parameter path the figure draws. */
export const FIGURE_ONLY: Readonly<Record<string, { path: string; why: string }>> = {
  'lobule/stain': { path: 'cirrhosis', why: 'the Cirrhosis button swaps the lobule for a cirrhotic one, and the trichrome stain is the whole point of the slide: the blue is the collagen the cirrhosis lays down (it prints no number; the later stain slides carry the HVPG)' },
  'ncph/psvd-nodules': { path: 'cirrhosis', why: 'the Cirrhosis button swaps the lobule for a cirrhotic one beside the PSVD nodules, drawn on the figure (it prints no number)' },
  'ncph/psvd-nodules-trichrome': { path: 'cirrhosis', why: 'the same Cirrhosis swap on the trichrome slide: the stain shows the collagen the cirrhosis lays down (no number printed)' },
  'tips-doppler/narrow': { path: 'stenosisSite', why: 'the narrowing moves along the stent, so the Doppler\'s jet moves with it; the gradient is the same' },
};
/** Controls known to show nothing yet: `deck/slide/label` → what they wait on. */
export const PENDING: Readonly<Record<string, string>> = {
};

/** The instruments that draw the model's flows and pressures beyond the numbers the slide prints. */
const DRAWS_FLOWS = new Set(['doppler', 'flows', 'profile', 'curve', 'flowtime', 'shift', 'trace', 'fluid', 'stent', 'abdomen']);

const nodeSeq: Seq = async (steps, base) => {
  const got: { fp?: unknown; snap?: unknown; params?: unknown }[] = [];
  const core = createCore((m: { type: string; i?: number; fp?: unknown; snap?: unknown; params?: unknown }) => { if (m.type === 'seqStep') got[m.i!] = m; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps, base, reqId: 1 });
  core.dispose();
  return got;
};

const valueAtPath = (o: unknown, path: string): unknown => path.split('.').reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined), o);
/** The flows or pressures moved by more than 1 % somewhere. */
function flowsMoved(a: Fp | undefined, b: Fp | undefined): boolean {
  for (const k of ['Q', 'P'] as const) {
    const x = a?.at?.[k], y = b?.at?.[k];
    if (!x || !y) continue;
    for (let j = 0; j < x.length; j++) if (Math.abs(x[j]! - y[j]!) > 0.01 * Math.max(Math.abs(x[j]!), Math.abs(y[j]!), 1e-3)) return true;
  }
  return false;
}

/** What decides a deck's verdict: this file's imports, stopping at the figure (src/scene) and React components; the lens list, the one value read from the scene, is in the salt. tests/bake-sig.test.ts holds the boundary. */
export const MEMO_ENTRIES = ['tests/controls-effect-check.ts'], MEMO_SKIP = ['scene', 'components'];
export interface Seen { where: string; what: string }

/** Check every control of every slide of these decks; returns what each control was seen to do (for a report). */
export async function checkDecks(ids: readonly string[]): Promise<Seen[]> {
  const seen: Seen[] = [], fails: string[] = [], pendingHit = new Set<string>();
  for (const id of ids) {
    // (the engine plays each deck's presses the same every time, so the verdict is kept on disk per deck, keyed on the files this imports up to the figure and the deck's words: tests/disk-memo.ts, PPS_NO_MEMO=1 runs it live)
    const one = await memoAsync(`controls-effect-${id}`, MEMO_ENTRIES, () => checkDeck(id), fnv(JSON.stringify([(await loadSource(id)).slides, LENS_IDS])), MEMO_SKIP);
    seen.push(...one.seen); fails.push(...one.fails); for (const k of one.pendingHit) pendingHit.add(k);
  }
  for (const k of Object.keys(PENDING)) if (pendingHit.has(k)) fails.push(`${k}: now shows a change; take it off PENDING`);
  assert.deepEqual(fails, [], fails.join('\n'));
  return seen;
}

async function checkDeck(id: string): Promise<{ seen: Seen[]; fails: string[]; pendingHit: string[] }> {
  const seen: Seen[] = [], fails: string[] = [], pendingHit = new Set<string>();
  {
    const d = await loadSource(id);
    const slides = d.slides as CopiedSlide[];
    const last = slides.reduce((m, s, i) => (controlsOf(s) ? i : m), -1);
    if (last < 0) return { seen, fails, pendingHit: [] };
    const seq = sequencer(1), core = createCore((m: never) => seq.message(m));
    core.handle({ type: 'run', running: false });
    await core.handle({ type: 'sequence', steps: chainOf(slides.slice(0, last + 1)), reqId: 1 });
    core.dispose();
    const res = (seq.results as StepResult[]).slice(1);
    for (const [i, s] of slides.entries()) {
      const c = controlsOf(s);
      if (!c || !(c.compare || c.whatIf)) continue;
      const where = `${id}/${s.id}`, own = res[i]!, ownFp = own.fp as Fp;
      // (a slide cut into several by decks/overlay.ts SPLIT_PAGES carries its buttons on the last page, `jet-2`: its FIGURE_ONLY and PENDING entries are written under the slide's own id, `jet`)
      const whole = where.replace(/-\d+$/, ''), entry = <T,>(table: Readonly<Record<string, T>>, k: string, label?: string): { key: string; v: T } | null => {
        for (const w of [k, ...(k === whole ? [] : [whole])]) { const key = label == null ? w : `${w}/${label}`; if (table[key] !== undefined) return { key, v: table[key] as T }; }
        return null;
      };
      const tool = (s.tool as { kind?: string } | undefined)?.kind ?? '';
      const t = tilesAt(slides, res as never, i, false);
      const lineKeys = tokensOf(String(s.line ?? '')).flatMap(({ token }) => (token.kind === 'value' && !(token as { at?: string }).at ? [(token as { key: string }).key] : []));
      const inst = tool === 'hvpg' ? ['whvp', 'fhvp', 'hvpg'] : tool === 'trial' && (s.tool as { pressure?: boolean }).pressure ? ['hvpg'] :   // (a trial card with `pressure` draws the HVPG scale, 29 Nov: it prints the slide's HVPG and the one before)
         tool === 'fibroscan' ? ['lsm', 'ssm'] : [];
      const keys = [...new Set([...lineKeys, ...((s.tiles as string[] | undefined) ?? []), ...((s.key as string[] | undefined) ?? []), ...(t?.keys ?? []), ...(t?.head ?? []), ...inst])].filter((k) => k in TILE);
      const printed = (fp: Fp) => keys.filter((k) => valueText(k, fp as never) !== valueText(k, ownFp as never)).map((k) => `${k} ${valueText(k, ownFp as never)} → ${valueText(k, fp as never)}`);
      const judge = (label: string, fp: Fp | undefined, params: unknown): void => {
        const at = `${where}/${label}`;
        if (!fp) { fails.push(`${at}: no state came back`); return; }
        const p = printed(fp), pend = entry(PENDING, where, label);
        if (p.length) { seen.push({ where: at, what: p.join(', ') }); if (pend) pendingHit.add(pend.key); return; }
        if (DRAWS_FLOWS.has(tool) && flowsMoved(fp, ownFp)) { seen.push({ where: at, what: `the ${tool} moves (flows)` }); if (pend) pendingHit.add(pend.key); return; }
        const fig = entry(FIGURE_ONLY, where)?.v;
        if (fig && JSON.stringify(valueAtPath(params, fig.path)) !== JSON.stringify(valueAtPath(own.params, fig.path))) { seen.push({ where: at, what: `figure: ${fig.path}` }); return; }
        if (pend) { seen.push({ where: at, what: `PENDING: ${pend.v}` }); return; }
        fails.push(`${at}: changes nothing the slide shows (it prints ${keys.join(', ') || 'no readings'}${tool ? `, its ${tool} card` : ''})`);
      };
      if (c.compare) {
        const opts = c.compare.opts;
        const lens = opts.filter((o) => o.how === 'lens'), instr = opts.filter((o) => o.gate || o.tool);
        if (lens.length) {
          for (const o of lens) if (!o.own || o.lens) assert.ok((LENS_IDS as readonly string[]).includes(o.lens ?? ''), `${where}/${o.label}: "${o.lens}" is not a lens`);
          assert.ok(new Set(lens.map((o) => o.lens ?? 'own')).size >= 2, `${where}: the lens buttons all show one lens`);
          seen.push({ where, what: `lens: ${lens.map((o) => o.lens).join(' / ')}` });
        }
        if (instr.length) {
          assert.ok(new Set(instr.map((o) => JSON.stringify([o.gate ?? null, o.tool ?? null]))).size >= 2, `${where}: the instrument buttons all set one thing`);
          seen.push({ where, what: `instrument: ${instr.map((o) => o.gate ?? JSON.stringify(o.tool)).join(' / ')}` });
        }
        // (a unit row, 8 Dec 2026: the lobule drawn another way is the figure's own change, the model is left alone; the buttons must be different units, one of them the slide's own)
        const units = opts.filter((o) => o.how === 'unit');
        if (units.length) {
          for (const o of units) assert.ok(typeof o.unit === 'string' && o.unit.length > 0, `${where}/${o.label}: a unit button names its unit`);
          assert.ok(new Set(units.map((o) => o.unit)).size === units.length, `${where}: two unit buttons draw the same unit`);
          seen.push({ where, what: `unit: ${units.map((o) => o.unit).join(' / ')}` });
        }
        // (a stain row, fff11bd11: the figure's own change like a unit row; the buttons must name different stains)
        const stains = opts.filter((o) => o.how === 'stain');
        if (stains.length) {
          for (const o of stains) assert.ok(typeof o.stain === 'string' && o.stain.length > 0, `${where}/${o.label}: a stain button names its stain`);
          assert.ok(new Set(stains.map((o) => o.stain)).size === stains.length, `${where}: two stain buttons draw the same stain`);
          seen.push({ where, what: `stain: ${stains.map((o) => o.stain).join(' / ')}` });
        }
        const stepI = stepOf(s) as Replay['step'];
        const replay = i > 0 ? replayOf(stepI, res[i - 1], changesAction(opts)) : undefined;
        for (const o of opts.filter((x: CompareOpt) => x.how !== 'lens' && x.how !== 'unit' && x.how !== 'stain' && !x.gate && !x.tool && !x.own)) {
          const j = o.slide ? slides.findIndex((x) => x.id === o.slide) : i;
          const got = await variantStateOf(nodeSeq, new Map(), { slideKey: where, ...(replay && o.how === 'params' ? { replay } : {}) }, o, own, res[j]);
          judge(o.label, got?.state?.fp as Fp | undefined, got?.state?.params);
        }
      }
      if (c.whatIf && !c.whatIf.tool) {
        const w = c.whatIf, ends: { x: number; fp?: Fp; params?: unknown }[] = [];
        for (const x of [w.min, w.max]) {
          const got = await variantStateOf(nodeSeq, new Map(), { slideKey: where }, sliderOpt(w.paths, x), own, undefined);
          ends.push({ x, fp: got?.state?.fp as Fp | undefined, params: got?.state?.params });
        }
        // (one end is often the slide's own value: the slider has to move something at the other)
        const moved = ends.filter((e) => e.fp && (printed(e.fp).length || (DRAWS_FLOWS.has(tool) && flowsMoved(e.fp, ownFp))));
        if (moved.length) seen.push({ where: `${where}/what if ${w.label}`, what: moved.map((e) => `${e.x}: ${printed(e.fp!).join(', ') || `the ${tool} moves`}`).join('; ') });
        else fails.push(`${where}/what if ${w.label}: neither end of the slider changes anything the slide shows`);
      } else if (c.whatIf?.tool) seen.push({ where: `${where}/what if ${c.whatIf.label}`, what: `instrument option ${c.whatIf.tool} ${c.whatIf.min}..${c.whatIf.max}` });
    }
  }
  return { seen, fails, pendingHit: [...pendingHit] };
}

/** The decks that have live controls, in shares of about equal time (tests/controls-effect-*.test.ts). */
export const SHARES: readonly (readonly string[])[] = [
  ['carvedilol', 'albumin', 'endoscopy', 'ncph'],
  ['ten-years', 'spleen'],
  ['tips-complete', 'lobule'],
  ['cause-treated', 'tips-candidacy', 'budd-chiari', 'varices'],
  ['stiffness', 'ascites', 'hyperdynamic', 'tipping'],
  ['prehepatic', 'landmark-trials', 'sites', 'two-lesions'],
  ['where-resistance', 'treatment', 'circuit', 'gastric-varices'],
  ['meso-rex', 'tips-doppler', 'day', 'pregnancy', 'two-inflows'],
  ['encephalopathy', 'kidney', 'outflow', 'recompensation'],
];
