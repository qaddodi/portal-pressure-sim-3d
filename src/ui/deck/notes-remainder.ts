// The remainder after a procedure that takes a stated amount off, as the printed notes work it: the printed start less the printed amount (tokens.ts paperLeft), so a reader's subtraction on the
// page gives it. The albumin talk's tap printed "6.4 L ... LVP drains 6 L, leaving 0.5 L" (design lead, NUMBERS; the owner, 15 Dec: "print the remainder as the printed start minus the
// printed drain", for every talk, not the one slide). The slide's drain is its copied action's `mL` (a paracentesis); the start is the slide before's printed reading, the one the page shows.
// The rest of the page reads the model's number as before; only this reading's last digit moves, and only when the model's own remainder is within it.
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { paperLeft } from '../text/tokens.ts';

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
