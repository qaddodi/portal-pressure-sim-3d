// What a snapshot may ask for, and the check that stands in front of every request (docs/snapshot.md). Pure: a Node test drives it.
// The first API is restricted to the synthetic teaching presets, the four views and the looks the app has. Unknown fields, non-finite numbers, bad combinations,
// path separators and duplicate output ids are all refused by name before the page moves.
import { LOOK_IDS } from '../../looks/looks.ts';
import { LOOK_VIEWS, type LookView } from '../look-states.ts';
import { UI } from '../../ui/strings.generated.ts';
import { SnapshotError, type Target } from './types.ts';

const KEYS = ['id', 'preset', 'view', 'look', 'orbitDeg', 'panel', 'chevrons'] as const;
const PANELS = ['none', 'pressure'] as const;
/** A file name the runner may write: letters, digits, dot, dash, underscore, never a separator or a leading dot. */
export const SAFE_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
/** Views the first coordinator can reach with the Tests card open or closed. Lobule and Sinusoid are microscopy: their own batch (docs/snapshot.md, PR 4). */
export const BODY_VIEWS: readonly LookView[] = ['anatomic', 'circuit'];

export const registeredPresets = (): string[] => UI.presets.map((p) => p.id);

/** The target checked and copied, or a SnapshotError naming what was wrong. `seen` is the ids already taken in this run (a duplicate output id is refused). */
export function checkTarget(t: unknown, seen: ReadonlySet<string> = new Set(), presets: readonly string[] = registeredPresets()): Target {
  const bad = (code: string, msg: string): never => { throw new SnapshotError(code, 'target', msg); };
  if (!t || typeof t !== 'object' || Array.isArray(t)) return bad('target-shape', 'a target is an object');
  const o = t as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!(KEYS as readonly string[]).includes(k)) bad('unknown-field', `unknown field ${JSON.stringify(k)}`);
  for (const k of KEYS) if (!(k in o)) bad('missing-field', `missing field ${k}`);
  if (typeof o.id !== 'string' || !SAFE_ID.test(o.id)) bad('bad-id', `id must match ${SAFE_ID} (no path separators): ${JSON.stringify(o.id)}`);
  if (seen.has(o.id as string)) bad('duplicate-id', `output id ${o.id} is used twice`);
  if (typeof o.preset !== 'string' || !presets.includes(o.preset)) bad('unknown-preset', `no preset called ${JSON.stringify(o.preset)}`);
  if (typeof o.view !== 'string' || !LOOK_VIEWS.includes(o.view as LookView)) bad('unknown-view', `no view called ${JSON.stringify(o.view)}`);
  if (typeof o.look !== 'string' || !LOOK_IDS.includes(o.look as never)) bad('unknown-look', `no look called ${JSON.stringify(o.look)}`);
  if (typeof o.orbitDeg !== 'number' || !Number.isFinite(o.orbitDeg) || Math.abs(o.orbitDeg) > 360) bad('bad-orbit', `orbitDeg must be a finite number within 360: ${String(o.orbitDeg)}`);
  if (typeof o.panel !== 'string' || !(PANELS as readonly string[]).includes(o.panel)) bad('unknown-panel', `no panel called ${JSON.stringify(o.panel)}`);
  if (typeof o.chevrons !== 'boolean') bad('bad-chevrons', 'chevrons is true or false');
  const t2 = o as unknown as Target;
  if (!BODY_VIEWS.includes(t2.view)) bad('view-not-supported', `${t2.view} is microscopy: it is not in the first set of targets`);
  if (t2.orbitDeg !== 0 && t2.view !== 'anatomic') bad('bad-combination', 'a turned figure is the anatomic view only');
  if (t2.panel === 'pressure' && t2.view === 'circuit') bad('bad-combination', 'the Pressure pane is asked with the anatomic view here');
  return { id: t2.id, preset: t2.preset, view: t2.view, look: t2.look, orbitDeg: t2.orbitDeg, panel: t2.panel, chevrons: t2.chevrons };
}

/** A whole list of targets checked together (duplicates across the list refused). */
export function checkTargets(list: readonly unknown[], presets?: readonly string[]): Target[] {
  const seen = new Set<string>(), out: Target[] = [];
  for (const t of list) { const c = checkTarget(t, seen, presets); seen.add(c.id); out.push(c); }
  return out;
}
