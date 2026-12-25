// A test that builds the scene (new CelScene) lays in the baked skins (public/anatomy/skins.bin and circuit-skins.bin) or remeshes every vessel live, about 35 s. `npm test` bakes them first
// (scripts/ensure-baked.mjs, pretest); a file run on its own in a fresh container (`node --test tests/x.test.ts`, the pre-push) used to SKIP for want of them, so a judging test passed by not running.
// The same rule as ensure-baked: baked, and not older than the skin code or the circuit's skins. Costs nothing once baked (about 35 s cold).
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

/** True when both skin files exist and are newer than the code that makes them. */
export function skinsCurrent(): boolean {
  const files = ['skins.bin', 'circuit-skins.bin'].map((n) => here(`../public/anatomy/${n}`));
  if (!files.every(existsSync)) return false;
  const dir = here('../src/scene/vessels/skin/');
  const newest = Math.max(statSync(here('../src/scene/circuit/skins.ts')).mtimeMs, ...readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => statSync(dir + f).mtimeMs));
  return files.every((f) => statSync(f).mtimeMs >= newest);
}

/** Bakes the skins when they are missing or older than their code; returns at once when current. Call it at the top of a test that builds the scene. */
export function ensureSkinsBaked(): void {
  if (skinsCurrent()) return;
  const r = spawnSync(process.execPath, [here('../scripts/bake-skins.mjs')], { stdio: 'inherit' });
  // (the bake skips by its signature and leaves the file times alone, so on a fresh checkout current files can look older than their code)
  if (r.status !== 0 || !['skins.bin', 'circuit-skins.bin'].every((n) => existsSync(here(`../public/anatomy/${n}`)))) throw new Error('the baked skins could not be made (node scripts/bake-skins.mjs), so the scene would remesh every vessel live');
}
