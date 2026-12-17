// The engine host's last frame after a preset is loaded: a run of the engine files alone, so it is kept on disk for every test that reads one (disk-memo.ts) instead of each file settling the same patient again.
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { memoAsync } from './disk-memo.ts';

export type PresetFrame = { D: ArrayLike<number>; Q: ArrayLike<number>; Qf: ArrayLike<number> } & Record<string, any>;
export const presetFrame = (preset: string): Promise<PresetFrame> => memoAsync(`frame-${preset}`, ['src/engine/hales/host/worker-core.js'], async () => {
  const out: { type: string }[] = [], core = createCore((m: { type: string }) => out.push(m));
  await core.handle({ type: 'init' }); await core.handle({ type: 'preset', id: preset, reqId: 1 });
  core.dispose();
  return { ...out.filter((m) => m.type === 'frame').at(-1) } as never;
});
