// Whether this patient's liver is a living-donor graft, and its volume: the one test the figure and the screens share (docs/approved/liver-graft.md).
import { WHOLE_LIVER_ML } from '../engine/model/graft.ts';

/** This liver is a graft: smaller than a whole one. */
export const isGraft = (p: { liverSize?: number } | null | undefined): boolean => (p?.liverSize ?? 1) < 1;
export const graftMl = (p: { liverSize?: number }): number => Math.round((p.liverSize ?? 1) * WHOLE_LIVER_ML);
