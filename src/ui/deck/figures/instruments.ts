// The instruments' pictures in the printed notes, drawn in the frame app at their slides' states (owner, 14 Dec 2026: capture the scope and the abdomen
// in the frame app at the slide's state, the same way the 3D figures are drawn). The slides' figures are asked for by blocks.ts; an instrument is not a
// figure of the block, so it is asked for here, after the figures, one picture to a slide whose card is the instrument, and handed over as an extra under
// `<kind>:<slide id>` (protocol.ts). The notes lay it as a chart of the slide (figures/instrument-merge.ts). A picture that cannot be drawn is left out;
// nothing here may cost the talk a figure, so every step is caught.
import type { Deck } from '../../../decks/schema.ts';
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import { type InstrumentKind } from './protocol.ts';
import { endOf } from './item-of.ts';
import type { SnapshotApi } from '../../../debug/snapshot/types.ts';
import type * as Plan from '../../debug/audit/capture-fast-plan.ts';

/** A slide whose card is an instrument the notes draw, and the options its card gives it (the scope's air, red, readings). */
export interface ScopeSlide { slide: string; tool: Record<string, unknown>; kind: InstrumentKind }

/** Endoscopy-specific wording in a slide title or kicker that calls for the app's scope view in the printed notes. */
const ENDO_TITLE_RE = /\b(endoscop\w*|evl|band(?:ed|ing|s)?|ligation|red wale|cherry[- ]red|white nipple|stigmata)\b/i;

/** Whether a slide carries endoscopy content (a scope card, scope tile, bleed/banding action, or endoscopy title/kicker) so the printed notes include the app's scope view. */
function wantsScope(s: Pick<Deck['slides'][number], 'id' | 'title' | 'table'>, raw: Record<string, unknown> | undefined): boolean {
  const tool = raw?.tool as Record<string, unknown> | undefined;
  if (tool?.kind === 'scope' || raw?.scopeTile) return true;
  const act = (raw?.action as { kind?: string } | undefined)?.kind;
  if (act === 'band' || act === 'rupture') return true;
  if (tool?.kind === 'path' || s.table) return false;
  const kicker = String(raw?.kicker ?? '').trim();
  return /^endoscopy$/i.test(kicker) || ENDO_TITLE_RE.test(String(s.title ?? ''));
}

/** The slides of `deck` that print the `kind` instrument (a talk of your own has none). Pure. */
export function instrumentSlidesOf(deck: Pick<Deck, 'id' | 'slides'>, kind: InstrumentKind): ScopeSlide[] {
  const cs = copiedOf(deck.id);
  if (!cs) return [];
  const out: ScopeSlide[] = [];
  deck.slides.forEach((s, i) => {
    const raw = cs.slides[i] as Record<string, unknown> | undefined;
    const tool = raw?.tool as Record<string, unknown> | undefined;
    if (kind === 'scope') {
      if (wantsScope(s, raw)) out.push({ slide: s.id, tool: tool?.kind === 'scope' ? tool : { kind: 'scope' }, kind });
    } else if (tool?.kind === 'abdomen') {
      out.push({ slide: s.id, tool, kind });
    }
  });
  return out;
}
export const scopeSlidesOf = (deck: Pick<Deck, 'id' | 'slides'>): ScopeSlide[] => instrumentSlidesOf(deck, 'scope');
/** Every slide whose instrument the notes draw: the scope's, then the abdomen's. */
export const allInstrumentSlides = (deck: Pick<Deck, 'id' | 'slides'>): ScopeSlide[] => [...instrumentSlidesOf(deck, 'scope'), ...instrumentSlidesOf(deck, 'abdomen')];
/** The key a slide's instrument is kept under. */
export const instrumentKey = (x: Pick<ScopeSlide, 'kind' | 'slide'>): string => `${x.kind}:${x.slide}`;

export interface TakeEnv {
  api: SnapshotApi; plan: typeof Plan; items: readonly Plan.FastItem[]; scopes: readonly ScopeSlide[];
  extra: (key: string, svg: string) => void; stopped: () => boolean;
  /** waits `ms` of real time, then gives null */
  real: (ms: number) => Promise<null>; limit: number;
}

/** Takes each slide's instrument picture: the slide is set as a figure's is (its end), the picture drawn from the model as it stands there, the page checked after. */
export async function takeScopes(env: TakeEnv): Promise<void> {
  if (!env.scopes.length) return;
  const { scopePaperSvg } = await import('../../tests/endo/print.ts');
  const { scopeOptions } = await import('../../tests/endo/readings.ts');
  const { abdomenPaperSvg } = await import('../../tests/abdomen/print.ts');
  for (const sc of env.scopes) {
    if (env.stopped()) break;
    const it = endOf(env.items, sc.slide);
    if (!it) continue;
    try {
      env.api.beginPicture?.(it.id);
      const one = async (): Promise<string | null> => {
        const ticket = await env.api.prepare(env.plan.slideTargetOf(it, 'light'));
        try {
          const id = `${sc.kind.slice(0, 2)}-${sc.slide}`;
          const svg = sc.kind === 'scope' ? await scopePaperSvg(scopeOptions(sc.tool), id) : abdomenPaperSvg(id);
          return svg && env.api.verify(ticket).valid ? svg : null;
        } finally { env.api.release(ticket); }
      };
      const failed = (e: unknown): null => { console.warn(`[notes] ${sc.slide}: the ${sc.kind}: ${String((e as Error)?.message ?? e)}`); return null; };
      const svg = await Promise.race([one().catch(failed), env.real(env.limit)]);
      env.api.endPicture?.();
      if (svg) env.extra(instrumentKey(sc), svg);
      else console.warn(`[notes] ${sc.slide}: the ${sc.kind} printed without a picture`);
    } catch (e) { console.warn(`[notes] ${sc.slide}: the ${sc.kind}: ${String((e as Error)?.message ?? e)}`); }
  }
}
