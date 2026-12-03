// The skin worker (skin-aside.ts): plans and meshes a junction skin's rebuild off the page's thread (SkinSet.answer: the same code the page ran in its frame, 30 ms to 6.5 s a skin in node, P10-01)
// and posts the skin back as a bake, which the page lays in with nothing to mesh.
import { SkinSet, type SkinAsk } from './skin-set.ts';
import { setSmoothJoins } from '../join-mode.ts';
import { clock } from '../../../clock/frame.ts';

self.onmessage = (e: MessageEvent<SkinAsk>) => {
  setSmoothJoins(e.data.mode);
  const a = SkinSet.answer(e.data, () => clock.now());
  (self as { postMessage(m: unknown): void }).postMessage(a);
};
