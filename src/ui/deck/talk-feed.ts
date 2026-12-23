// The talk as words, for a screen that runs beside it (the Presenter view, presenter-link.ts, and the iPhone remote, remote/remote-host.ts): each stop the talk reaches,
// with the model's numbers for it. The notes model and the say lines come when the first watcher asks, so the boot never carries them.
import { useUi, type Aside } from '../ui-store.ts';
import { lineText } from './line-text.ts';
import { plainText } from '../text/tokens.ts';
import { slideFps, type Fp } from '../talk/slide-states.ts';
import type { Deck } from '../../decks/schema.ts';
import type { View } from './presenter-views.ts';

export interface Talk {
  deck: { id: string; title: string; minutes?: number | undefined };
  views: View[]; stop: number; beat: number; beats: number;
  /** in an aside: the slide the question was asked on, of how many (`deck.id` stays that talk's, so its clock goes on) */
  aside: { stop: number; n: number; title: string; made: Aside['made'] } | null;
  /** slide i's words with its own numbers in them */
  say(i: number): (t: string) => string;
}

let numbers: { deck: string; fps: Fp[] } | null = null;
let sayOf: ((deck: string, slide: string) => string) | null = null;
let viewsOf: typeof import('./presenter-views.ts').viewsOf | null = null;
let loading = false;

const say = (fp: Fp | null) => (t: string) => { try { return lineText(String(t ?? ''), fp).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(); } catch { return String(t ?? ''); } };

/** The talk on screen now; null with no talk, undefined while its words are still coming. */
function talkNow(): Talk | null | undefined {
  const { deck, stops, pos, aside } = useUi.getState(), home = aside?.from;
  if (!deck || !stops.length) return null;
  if (!viewsOf) return undefined;
  const fps = numbers?.deck === deck.id ? numbers.fps : [];
  const byId = new Map(deck.slides.map((x, i) => [x.id, i]));
  const fpAt = (id: string): Fp | null => { const j = byId.get(id); return j == null ? null : fps[j] ?? null; };
  // (the notes read the model through the same braces as the slide's words, P-20; stop 0 is the outline, stop k the slide k, whose numbers are fps[k - 1])
  const views = viewsOf(deck, sayOf ?? undefined, (t, at) => plainText(t, fps[at] ?? null, fpAt));
  const at = stops[pos.stop];
  return {
    deck: { id: (home?.deck ?? deck).id, title: (home?.deck ?? deck).title, minutes: (home?.deck ?? deck).minutes }, views,
    aside: aside && home ? { stop: home.pos.stop, n: home.stops.length, title: viewsOf(home.deck)[home.pos.stop]?.title ?? '', made: aside.made } : null,
    stop: pos.stop, beat: pos.beat, beats: at?.kind === 'slide' ? at.beats : 1,
    say: (i) => say(fps[i - 1] ?? null),
  };
}

async function loadNumbers(d: Deck): Promise<void> {
  numbers = { deck: d.id, fps: [] };
  const fps = await slideFps(d).catch((): Fp[] => []);
  numbers = { deck: d.id, fps };
}

/** Calls `on` with the talk as it stands and again at every stop it reaches. Returns the stop. */
export function watchTalk(on: (t: Talk | null) => void): () => void {
  let dead = false;
  const tell = (): void => {
    if (dead) return;
    const d = useUi.getState().deck;
    if (d && numbers?.deck !== d.id) void loadNumbers(d).then(tell);
    const t = talkNow();
    if (t !== undefined) on(t);
  };
  if (!loading && (!viewsOf || !sayOf)) {
    loading = true;
    void Promise.all([import('./presenter-views.ts'), import('../../decks/say/index.ts')]).then(([v, s]) => { viewsOf = v.viewsOf; sayOf = s.sayOf; tell(); }, () => { loading = false; });
  }
  let at = useUi.getState();
  const off = useUi.subscribe((s) => { if (s.deck !== at.deck || s.pos !== at.pos || s.stops !== at.stops || s.aside !== at.aside) { at = s; tell(); } });
  tell();
  return () => { dead = true; off(); };
}
