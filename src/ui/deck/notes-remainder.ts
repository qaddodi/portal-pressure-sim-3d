// The remainder after a procedure that takes a stated amount off, as the printed notes work it: the printed start less the printed amount (tokens.ts paperLeft), so a reader's subtraction on the
// page gives it. The albumin talk's tap printed "6.4 L ... LVP drains 6 L, leaving 0.5 L" (design lead, NUMBERS; the owner, 15 Dec: "print the remainder as the printed start minus the
// printed drain", for every talk, not the one slide). The slide's drain is its copied action's `mL` (a paracentesis); the start is the slide before's printed reading, the one the page shows.
// The rest of the page reads the model's number as before; only this reading's last digit moves, and only when the model's own remainder is within it.
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { paperLeft } from '../text/tokens.ts';
import { fmt } from '../charts/fmt.ts';

/** The reading a procedure's amount takes off, by the action that takes it. */
const TAKES: Readonly<Record<string, string>> = { paracentesis: 'asc' };

type Act = { kind?: unknown; mL?: unknown };
/** The actions a slide runs: its own, and the one its tool's event runs. */
export const actionsOf = (cs: { action?: unknown; tool?: unknown }): Act[] => {
  const ev = (cs.tool as { event?: { action?: unknown } } | null | undefined)?.event?.action;
  return [cs.action, ev].flat(2).filter((a): a is Act => !!a && typeof a === 'object');
};

/** The talk's fingerprints as paper reads them: each slide that takes a stated amount off (a paracentesis of `mL`) has its remainder as printed start minus printed amount. Pure; the input is kept. */
export function paperRemainders<F extends Readonly<Record<string, unknown>>>(deck: { id: string; slides: readonly { id: string }[] }, fps: readonly F[]): F[] {
  const copied = copiedOf(deck.id);
  const out = fps.map((f) => f);
  if (!copied) return out;
  copied.slides.forEach((cs, k) => {
    if (k === 0) return;
    const acts = actionsOf(cs);
    const act = acts.find((a) => typeof a.kind === 'string' && TAKES[a.kind] && typeof a.mL === 'number');
    if (!act) return;
    const key = TAKES[act.kind as string]!;
    const prev = deck.slides.findIndex((s) => s.id === copied.slides[k - 1]!.id);
    if (prev < 0) return;
    deck.slides.forEach((s, i) => {
      if (s.id !== cs.id && s.id.replace(/-\d+$/, '') !== cs.id) return;
      const own = out[i]?.[key], left = paperLeft(key, out[prev]?.[key], act.mL as number, own);
      if (left == null || !out[i]) return;
      out[i] = { ...out[i]!, [key]: left } as F;
      // (the slides after it that carry the same state on, its next slide "unchanged", print the same remainder: one belly, one number)
      for (let j = i + 1; j < out.length && out[j]?.[key] === own; j++) out[j] = { ...out[j]!, [key]: left } as F;
    });
  });
  return out;
}

/** The abdomen picture's litres (ui/tests/abdomen/print.ts draws them from the model) as the page's remainder reads them, so the figure and the key line say one number
 *  ("leaving 0.4 L" beside a belly that said 0.5 L: owner, 18 Dec). Only the slides whose remainder paperRemainders moved are touched; other pictures are left alone. Pure. */
export function paperAbdomen(
  drawn: ReadonlyMap<string, readonly string[]> | undefined, talk: { slides: readonly { id: string }[] },
  was: readonly Readonly<Record<string, unknown>>[], now: readonly Readonly<Record<string, unknown>>[],
): ReadonlyMap<string, readonly string[]> | undefined {
  if (!drawn) return drawn;
  const out = new Map(drawn);
  talk.slides.forEach((sl, i) => {
    const a = was[i]?.asc, b = now[i]?.asc, svgs = drawn.get(sl.id);
    if (typeof a !== 'number' || typeof b !== 'number' || a === b || !svgs) return;
    const from = fmt(a / 1000, 1), to = fmt(b / 1000, 1);
    if (from === to) return;
    out.set(sl.id, svgs.map((svg) => (svg.includes(`Abdomen, ${from} liters of fluid`)
      ? svg.replaceAll(`Abdomen, ${from} liters`, `Abdomen, ${to} liters`).replaceAll(`>${from} L</text>`, `>${to} L</text>`) : svg)));
  });
  return out;
}

/** A time-lapse chart's day 0 is the settled state of the slide before (day-zero.ts), so its first ascites label says that slide's remainder as paper prints it ("0.4 L" under the key line,
 *  not the chart's own 0.5: owner, 18 Dec, Albumin Fig 4). Only a slide with no patient of its own, after a slide whose remainder paperRemainders moved. Pure. */
export function paperDayZero(
  drawn: ReadonlyMap<string, readonly string[]> | undefined, talk: { id: string; slides: readonly { id: string }[] },
  was: readonly Readonly<Record<string, unknown>>[], now: readonly Readonly<Record<string, unknown>>[],
): ReadonlyMap<string, readonly string[]> | undefined {
  if (!drawn) return drawn;
  const out = new Map(drawn), copied = copiedOf(talk.id);
  talk.slides.forEach((sl, i) => {
    const a = was[i - 1]?.asc, b = now[i - 1]?.asc, svgs = drawn.get(sl.id);
    if (i === 0 || typeof a !== 'number' || typeof b !== 'number' || a === b || !svgs) return;
    const cs = copied?.slides.find((c) => c.id === sl.id.replace(/-\d+$/, '')) as { preset?: unknown } | undefined;
    const from = fmt(a / 1000, 1), to = fmt(b / 1000, 1);
    if (cs?.preset || from === to) return;
    // (the label, its copies in the taller drawings' attributes (escaped), and the picture's own sentence "ascites 0.5 L to 0.7 L")
    const label = new RegExp(`(>|&gt;|ascites )${from.replace('.', '\\.')} L(?=</text>|&lt;/text&gt;| to )`, 'g');
    out.set(sl.id, svgs.map((svg) => svg.replace(label, `$1${to} L`)));
  });
  return out;
}
