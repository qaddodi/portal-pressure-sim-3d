// The instruments' pictures in the printed notes, drawn in the frame app at their slides' states (owner, 14 Dec 2026: capture the scope
// and the abdomen in the frame app at the slide's state, the same way the 3D figures are drawn). The slides' figures are asked for by
// blocks.ts; an instrument is not a figure of the block, so it is asked for here, after the figures, one picture to a slide whose card
// is the instrument, and handed over as an extra under `scope:<slide id>` (protocol.ts). The notes lay it as a chart of the slide
// (figures/instrument-merge.ts). A picture that cannot be drawn is left out; nothing here may cost the talk a figure, so every step is caught.
import type { Deck } from '../../../decks/schema.ts';
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import { INSTRUMENT_PREFIX } from './protocol.ts';
import { endOf } from './item-of.ts';
import type { SnapshotApi } from '../../../debug/snapshot/types.ts';
import type * as Plan from '../../debug/audit/capture-fast-plan.ts';

/** A slide whose card is the scope, and the options its card gives it (air, red, readings). */
export interface ScopeSlide { slide: string; tool: Record<string, unknown> }

/** The slides of `deck` whose data card is the scope (a talk of your own has none). Pure. */
export function scopeSlidesOf(deck: Pick<Deck, 'id' | 'slides'>): ScopeSlide[] {
  const cs = copiedOf(deck.id);
  if (!cs) return [];
  const out: ScopeSlide[] = [];
  deck.slides.forEach((s, i) => {
    const tool = (cs.slides[i] as { tool?: Record<string, unknown> } | undefined)?.tool;
    if (tool?.kind === 'scope') out.push({ slide: s.id, tool });
  });
  return out;
}
/** The key a slide's scope is kept under. */
export const scopeKey = (slide: string): string => `${INSTRUMENT_PREFIX}${slide}`;

export interface TakeEnv {
  api: SnapshotApi; plan: typeof Plan; items: readonly Plan.FastItem[]; scopes: readonly ScopeSlide[];
  extra: (key: string, svg: string) => void; stopped: () => boolean;
  /** waits `ms` of real time, then gives null */
  real: (ms: number) => Promise<null>; limit: number;
}

/** Takes each scope slide's picture: the slide is set as a figure's is (its end), the field drawn from the model as it stands there, the page checked after. */
export async function takeScopes(env: TakeEnv): Promise<void> {
  if (!env.scopes.length) return;
  const { scopePaperSvg } = await import('../../tests/endo/print.ts');
  const { scopeOptions } = await import('../../tests/endo/readings.ts');
  for (const sc of env.scopes) {
    if (env.stopped()) break;
    const it = endOf(env.items, sc.slide);
    if (!it) continue;
    try {
      env.api.beginPicture?.(it.id);
      const one = async (): Promise<string | null> => {
        const ticket = await env.api.prepare(env.plan.slideTargetOf(it, 'light'));
        try {
          const svg = await scopePaperSvg(scopeOptions(sc.tool), `sc-${sc.slide}`);
          return svg && env.api.verify(ticket).valid ? svg : null;
        } finally { env.api.release(ticket); }
      };
      const svg = await Promise.race([one().catch((e: unknown): null => { console.warn(`[notes] ${sc.slide}: the scope: ${String((e as Error)?.message ?? e)}`); return null; }), env.real(env.limit)]);
      env.api.endPicture?.();
      if (svg) env.extra(scopeKey(sc.slide), svg);
      else console.warn(`[notes] ${sc.slide}: the scope printed without a picture`);
    } catch (e) { console.warn(`[notes] ${sc.slide}: the scope: ${String((e as Error)?.message ?? e)}`); }
  }
}
