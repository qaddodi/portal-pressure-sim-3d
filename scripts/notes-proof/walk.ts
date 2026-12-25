// A talk's layout picked over the whole talk: the best few ways to each sheet are kept, rather than one sheet at a time (scripts/notes-recipes.mjs --walk).
// Only the page maker's own versions are laid, so no page looks any different in kind; the recorder keeps what it finds as the talk's recipe.
import { HOLE_MM, type SheetsOf, TRIES, type Try, type Unit, WIDE_TRIES, STRIP_LOOK, strippable } from '../../src/ui/deck/notes-lay-base.ts';
import { sheetHoles } from '../../src/ui/deck/notes-holes.ts';
import { fillSheets, growAll } from '../../src/ui/deck/notes-pages.ts';
import { featherSheets } from '../../src/ui/deck/notes-feather.ts';
import { sameOn, watched } from '../../src/ui/deck/notes-knobs.ts';
import { figWidths, shrunk, SEARCH_TRIES } from '../../src/ui/deck/notes-recipe.ts';

export interface WalkOpts {
  /** ways kept at each sheet; every version or the usual ones */
  beam: number; wide: boolean; combos: boolean; finish: number; limit: { holes: number; largestMm2: number }; base: ReadonlyMap<string, number>; pages: number
  /** how many whole layings come back, best first */
  top: number; say(m: string): void
}
interface State { by: number[]; q: Unit[]; back: () => void; aims: boolean; plates: number; path: Try[]; cost: number; holes: number; large: number; left: number }

/** What is left to lay, roughly: letters, and each picture as a paragraph or two. */
const weight = (q: readonly Unit[]): number => q.reduce((a, u) => a + words(u.el) + (u.fallback ?? []).reduce((b, f) => b + words(f.el), 0), 0);
const words = (e: Element): number => (e.tagName.toLowerCase() === 'svg' ? 900 : [...e.childNodes].reduce((a, k) => a + (k.nodeType === 1 ? words(k as Element) : k.textContent?.length ?? 0), 0));

/** Every version there is, with each two of the knobs together and the sizes between: all of them the page maker's own ways. */
const combined = (): Try[] => {
  const flags: Partial<Try>[] = [{}, { headUp: true }, { capAcross: true }, { capBeside: true }, { sideHead: true }, { tableWaits: true }, { tableWaits: true, tableOverleaf: true },
    { srcUp: true }, { wideWaits: true }, { runOn: true }, { grow: true }, { strip: true }, { bleed: false }, { snug: false }];
  const seen = new Set<string>(), out: Try[] = [];
  const add = (t: Try): void => { const k = JSON.stringify(Object.entries(t).sort()); if (!seen.has(k)) { seen.add(k); out.push(t); } };
  for (const t of [...WIDE_TRIES, ...SEARCH_TRIES]) add(t);
  for (const scale of [1, 0.86, 1.16, 0.93, 1.07, 0.8, 1.24, 0.74, 1.32]) for (const f of flags) for (const g of flags) add({ ...f, ...g, scale, spill: true });
  for (const scale of [1, 0.86, 1.16]) for (const f of flags) add({ ...f, scale, spill: false });
  return out;
};

/** Returns the walk for `SheetsOf.walk`; `out` receives the whole layings found, best first. */
export function walk(o: WalkOpts, out: Try[][]): NonNullable<SheetsOf['walk']> {
  const versions: readonly Try[] = o.combos ? combined() : [...(o.wide ? WIDE_TRIES : TRIES), ...SEARCH_TRIES];
  return function* ({ ctx, asItCame, leftOf }, q0) {
    const total = weight(q0), each = total / Math.max(1, o.pages), mm2 = o.limit.largestMm2 * 0.95, perSheet = o.limit.holes / Math.max(1, o.pages);
    const back0 = asItCame(q0), aims0 = ctx.aimsOut;
    let front: State[] = [{ q: q0, back: back0, aims: aims0, plates: 0, path: [], by: [], cost: 0, holes: 0, large: 0, left: total }];
    const done: State[] = [], t0 = Date.now();
    let laid = 0;
    const area = (h: { x0: number; y0: number; x1: number; y1: number }): number => (h.x1 - h.x0) * (h.y1 - h.y0);
    // (the limits are a count of holes and the size of the largest)
    const costOf = (holes: readonly { x0: number; y0: number; x1: number; y1: number }[]): number =>
      0.15 + holes.length + holes.map(area).reduce((a, x) => a + (x > mm2 ? 12 + (x - mm2) / 150 : 0) + x / 30000, 0);
    for (let level = 0; front.length && level < 45; level++) {
      const next = new Map<string, State>();
      for (const s of front) {
        const tried: { t: Try; used: ReadonlySet<keyof Try> }[] = [];
        // (every version is laid and read raw; the finishing passes, the slow part, are read on the best few that leave each remainder)
        const raw = new Map<string, { state: State; copy: HTMLElement; end: boolean; rawCost: number }[]>();
        for (const t of versions) {
          if (t.strip && !s.q.slice(0, STRIP_LOOK).some(strippable)) continue;
          if (tried.some((l) => sameOn(l.t, t, l.used))) continue;
          const watch = watched(t);
          const lay = function* (close: boolean) {
            s.back(); ctx.aimsOut = s.aims; ctx.plates = s.plates; ctx.kept = level; ctx.early.clear();
            return yield* ctx.laySheet(s.q, watch.probe, close);
          };
          let r = yield* lay(false);
          laid++;
          if (ctx.colo && !r.rest.length) {
            ctx.foot.insertBefore(ctx.colo, ctx.foot.firstElementChild);
            if (ctx.sheetOver()) { ctx.drop(ctx.sheet); r = yield* lay(true); }
          }
          tried.push({ t, used: watch.used });
          if (r.marks.none) { ctx.drop(ctx.sheet); continue; }
          const end = !r.rest.length, holes = sheetHoles(ctx.sheet, HOLE_MM, end) ?? [], small = shrunk(figWidths(ctx.sheet), o.base);
          const left = end ? 0 : weight(r.rest);
          const state: State = { q: r.rest, back: asItCame(r.rest), aims: ctx.aimsOut, plates: s.plates + ctx.laidPlates, path: [...s.path, t], by: s.by,
            cost: s.cost, holes: s.holes, large: s.large, left };
          const copy = ctx.sheet.cloneNode(true) as HTMLElement;
          ctx.drop(ctx.sheet);
          // (a way that places nothing new is not followed, or the laying would go round)
          if (!end && state.q.length === s.q.length && left >= s.left) continue;
          if (small) continue;
          const key = end ? 'end' : `${leftOf(state.q)}|${state.aims}|${state.plates % 2}`;
          const list = raw.get(key) ?? [];
          list.push({ state, copy, end, rawCost: costOf(holes) });
          list.sort((a, b) => a.rawCost - b.rawCost).splice(o.finish);
          raw.set(key, list);
        }
        for (const [key, list] of raw) {
          for (const c of list) {
            const rest = ctx.doc.createElement('div');
            rest.className = 'sheet';
            ctx.host.append(c.copy, rest);
            if (!c.end) { fillSheets(ctx.host, ctx.o.box); growAll(ctx.host); featherSheets(ctx.host); }
            const holes = sheetHoles(c.copy, HOLE_MM, c.end) ?? [];
            c.copy.remove(); rest.remove();
            const state: State = { ...c.state, by: [...s.by, holes.length], cost: s.cost + costOf(holes), holes: s.holes + holes.length,
              large: Math.max(s.large, ...holes.map(area)) };
            if (c.end) { done.push(state); continue; }
            const was = next.get(key);
            if (!was || state.cost < was.cost) next.set(key, state);
          }
        }
      }
      // (ways that have placed more are dearer by then: each is judged with what the rest of the talk would cost at the limit's rate)
      const rank = (s: State): number => s.cost + (s.left / each) * (perSheet + 0.15);
      front = [...next.values()].sort((a, b) => rank(a) - rank(b)).slice(0, o.beam);
      const lead = front[0];
      o.say(`sheet ${level + 1}: ${next.size} ways, ${laid} layings, ${Math.round((Date.now() - t0) / 1000)} s; best holes ${lead?.holes ?? '-'} large ${Math.round(lead?.large ?? 0)}, left ${Math.round((100 * (lead?.left ?? 0)) / total)}%; done ${done.length}`);
      // (nothing still going can beat what is finished)
      if (done.length) {
        const worst = done.map((d) => d.cost).sort((a, b) => a - b)[o.top - 1];
        if (worst !== undefined) front = front.filter((s) => s.cost < worst);
      }
    }
    done.sort((a, b) => a.cost - b.cost);
    for (const [n, d] of done.slice(0, o.top).entries()) o.say(`laying ${n + 1} by sheet, as searched: ${d.by.join(' ')}`);
    out.push(...done.slice(0, o.top).map((d) => d.path));
    const best = done[0];
    // (the composer lays the pick from the start)
    back0(); ctx.aimsOut = aims0; ctx.kept = 0; ctx.plates = 0; ctx.early.clear();
    return best ? best.path : [];
  };
}
