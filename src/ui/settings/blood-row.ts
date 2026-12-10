// The Advanced "− 500 mL" row at the blood loss floor (his pick A of 10 Dec 2026, docs/approved/blood-loss-floor.md): the row keeps its size and its name, its small line says how much
// blood is left, and at the floor Start dims and cannot be pressed. The engine says how much an instant loss can still take (metrics blood.room, engine.js bloodRoom: one source for the
// floor), and a press asks for no more than that, so History words what was taken (a last press of 300 mL reads "Hemorrhage 300 mL", never 500). Pure: Advanced.tsx draws it.
import type { EngineFrame } from '../../engine/index.ts';

/** What a press takes and the litres left, from a frame; null before the engine has said (the row then reads as it always did). */
export type BloodRow = { takes: number; leftL: number };

export function bloodRowOf(f: EngineFrame | null): BloodRow | null {
  // metrics.blood is the engine's blood ledger (metrics.js): volume (mL) and room (mL an instant loss can still take above the floor)
  const b = f?.metrics.blood as { volume?: unknown; room?: unknown } | null | undefined;
  if (!b || typeof b.volume !== 'number' || typeof b.room !== 'number' || !Number.isFinite(b.volume) || !Number.isFinite(b.room)) return null;
  return { takes: Math.max(0, Math.floor(b.room)), leftL: b.volume / 1000 };
}
/** The string a `useShownKey` reader gives: the printed litres and whether a press can still take blood ('' before the engine has said). */
export function bloodRowKey(f: EngineFrame | null): string {
  const r = bloodRowOf(f);
  return r ? `${r.leftL.toFixed(1)}|${r.takes >= 1 ? 1 : 0}` : '';
}
/** The small line under the row's name: the litres left, and at the floor why Start is quiet. `sub` is the row's own line ("hemorrhage"). */
export function bloodRowLine(sub: string, key: string): string {
  if (!key) return sub;
  const [l, can] = key.split('|');
  return can === '1' ? `${sub} · ${l} L of blood left` : `${sub} · ${l} L left, the least kept`;
}
/** The amount one press asks for: the row's own (500) but never more than the engine can still take; 0 when nothing is left to take (Start is off then). */
export function hemorrhageAsk(mL: number, f: EngineFrame | null): number {
  const r = bloodRowOf(f);
  return r ? Math.min(mL, r.takes) : mL;
}
