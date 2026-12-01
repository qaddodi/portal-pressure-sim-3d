// The flip button and backs on a slide's data card (docs/approved/card-edit.md, "the same fix in slides", owner 1 Dec 2026): the slide's Doppler, vessel cross-section, FibroScan and scope cards
// turn over to the same backs as the widget cards, and the card's box never changes (the back is laid over the picture's place, the picture stays under it). A slide's own settings win while it
// is up: a back's choice lives for that slide only (slide-tune.ts) and the next slide, or this one shown again, starts from its own. The abdomen card needs none (its two rows are on its face).
import { createPortal } from 'react-dom';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChartEnv } from '../charts/Chart.tsx';
import { CardBack, FlipButton, TuneCtx, useFlip, type TuneSource } from '../widgets/Flip.tsx';
import type { Tunes } from '../widgets/store.ts';
import { toolBoxKind } from './tool-box.ts';
import { SLIDE_BACK, slideDefaults, useSlideTune } from './slide-tune.ts';
import type { Deck, Slide } from '../../decks/schema.ts';
import '../widgets/flip.css';
import './slide-flip.css';

/** The settings a back has set on the slide now, for the pictures to read (empty off a slide or before a choice). */
export function useSlideTunes(): Tunes { return useContext(TuneCtx)?.tunes ?? {}; }
export function useSlideTuneSet(): TuneSource['set'] | null { return useContext(TuneCtx)?.set ?? null; }

export function SlideFlip({ deck, slide, children }: { deck: Deck; slide: Slide; children: ReactNode }): ReactNode {
  const paper = !!useContext(ChartEnv)?.print;
  const kind = toolBoxKind(slide), card = kind ? SLIDE_BACK[kind] : undefined;
  const key = `${deck.id}/${slide.id}`;
  const anchor = useRef<HTMLElement>(null);
  const [box, setBox] = useState<HTMLElement | null>(null);
  // (the whole card turns, its heading and readings with the picture: the slide's data card is the tool box's parent)
  const fl = useFlip(card ?? 'doppler', () => box?.closest<HTMLElement>('.pz-data') ?? box);
  const tunes = useSlideTune((s) => (s.key === key ? s.tunes : null)), setIn = useSlideTune((s) => s.set), reset = useSlideTune((s) => s.reset);
  const src = useMemo<TuneSource>(
    () => ({ tunes: tunes ?? {}, defaults: slideDefaults(slide.tool as Record<string, unknown> | undefined), set: (id, t) => setIn(key, id, t) }),
    [tunes, slide.tool, key, setIn],
  );
  // the card's box is the `.pz-tool` this renders in (ToolCard.tsx): the turn and the face are written on it, the back and the button are laid in it
  useLayoutEffect(() => { setBox(card && !paper ? anchor.current?.closest<HTMLElement>('.pz-tool') ?? null : null); }, [card, paper]);
  // (a slide's settings go with it)
  useEffect(() => () => reset(key), [key, reset]);
  useLayoutEffect(() => {
    if (!box) return;
    box.dataset.flip = '';
    box.dataset.face = fl.face;
    return () => { delete box.dataset.flip; delete box.dataset.face; };
  }, [box, fl.face]);
  if (!card) return <>{children}</>;
  return (
    <TuneCtx.Provider value={src}>
      <i ref={anchor} className="sl-anchor" hidden />
      {children}
      {box ? createPortal(<>{fl.face === 'back' ? <CardBack id={card} /> : null}<FlipButton face={fl.face} onFlip={fl.flip} /></>, box) : null}
    </TuneCtx.Provider>
  );
}
