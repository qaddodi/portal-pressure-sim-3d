// The instruments' pictures that came with the figures (instruments.ts, key `scope:<slide id>`) laid with the slide's charts, so the notes print each as a figure of its slide, numbered in the
// one sequence with the rest (handout.ts picturesHTML). The slides' own figures are left as they were, without them. Pure.
import { INSTRUMENT_PREFIX, isInstrumentKey } from './protocol.ts';

export function withInstruments(
  charts: ReadonlyMap<string, readonly string[]> | undefined, figures: ReadonlyMap<string, string> | undefined,
): { charts: ReadonlyMap<string, readonly string[]> | undefined; figures: ReadonlyMap<string, string> | undefined } {
  if (!figures || ![...figures.keys()].some(isInstrumentKey)) return { charts, figures };
  const own = new Map<string, string>(), out = new Map<string, readonly string[]>(charts ?? []);
  for (const [k, svg] of figures) {
    if (!isInstrumentKey(k)) { own.set(k, svg); continue; }
    const slide = k.slice(INSTRUMENT_PREFIX.length);
    out.set(slide, [...(out.get(slide) ?? []), svg]);
  }
  return { charts: out, figures: own.size ? own : undefined };
}
