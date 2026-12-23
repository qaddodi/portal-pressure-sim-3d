// What the phone's page has heard from the computer (remote-phone.tsx fills it, its parts read it).
import { create } from 'zustand';
import { clock } from '../../../clock/frame.ts';
import type { LinkState } from './remote-phone-link.ts';
import { liveView } from './remote-live-view.ts';
import { joiner, type FoundRow, type MacMsg, type PhoneMsg, type SlideName, type TalkState } from './remote-wire.ts';

export interface Shown {
  state: LinkState; talk: TalkState | null; at: number; ended: boolean;
  list: { name: string; items: SlideName[] } | null;
  /** the picture on show and the one it fades in over; `under`: it came in under the moving picture, which fades off it */
  pics: { id: number; src: string; under?: boolean }[];
  /** each slide's last picture, by its place in the list */
  thumbs: Readonly<Record<number, string>>;
  /** the answer to question `n` */
  found: { n: number; rows: FoundRow[] } | null;
  /** what came of the last row chosen, counted so the same answer twice is heard twice */
  picked: { k: number; why: string } | null;
}
export const useShown = create<Shown>(() => ({ state: 'connecting', talk: null, at: 0, ended: false, list: null, pics: [], thumbs: {}, found: null, picked: null }));

export const heardLine = (state: LinkState): void => useShown.setState({ state });

let pictureId = 0;
const join = joiner(), joinLive = joiner();
/** A picture once it is decoded, so it never paints in bands. */
async function decoded(data: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = `data:image/jpeg;base64,${data}`;
  await img.decode().catch(() => undefined);
  return img;
}
/** The last moving picture of a slide: the slide list's picture of it when the talk left before a sharp one came. */
let filmed: { at: number; src: string } | null = null;
function keepFilmed(): void {
  const f = filmed;
  filmed = null;
  if (f) useShown.setState((s) => (s.thumbs[f.at] ? {} : { thumbs: { ...s.thumbs, [f.at]: f.src } }));
}
export function take(m: MacMsg, say: (m: PhoneMsg) => void): void {
  if (m.t === 'talk') { if (m.s.aside || m.s.i !== filmed?.at) keepFilmed(); useShown.setState({ talk: m.s, at: clock.now(), ended: false }); }
  else if (m.t === 'list') useShown.setState((s) => ({ list: { name: m.name, items: m.items }, ...(s.list?.name === m.name ? {} : { thumbs: {} }) }));
  else if (m.t === 'end') useShown.setState({ ended: true });
  else if (m.t === 'found') useShown.setState({ found: { n: m.n, rows: m.rows } });
  else if (m.t === 'picked') useShown.setState((s) => ({ picked: { k: (s.picked?.k ?? 0) + 1, why: m.why } }));
  else if (m.t === 'live') {
    const data = joinLive(m);
    if (!data) return;
    const id = ++pictureId;
    if (m.at !== undefined) filmed = { at: m.at, src: `data:image/jpeg;base64,${data}` };
    void decoded(data).then((img) => { if (id === pictureId) liveView.show(img); say({ t: 'seen', id: m.id }); });
  } else if (m.t === 'pic') {
    const data = join(m);
    if (!data) return;
    const id = ++pictureId, at = m.at;
    void decoded(data).then(({ src }) => {
      if (at !== undefined) useShown.setState((s) => ({ thumbs: { ...s.thumbs, [at]: src } }));
      if ((useShown.getState().pics.at(-1)?.id ?? 0) > id) return;
      const under = liveView.on;
      useShown.setState((s) => ({ pics: [...s.pics.slice(-1), { id, src, under }] }));
      // (a newer moving picture is already on its way: it stays)
      if (id === pictureId) liveView.hide();
    });
  }
}
