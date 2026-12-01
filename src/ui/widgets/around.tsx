// Around the last procedure (the Decide card, Opus first-principles review rec 89, owner 1 Dec 2026): the slide decks' procedure graph (charts/evgraph, `evgraph` on 8 slides) on the live patient. Two
// readings around the moment a procedure changed the patient: a stent's PPG and liver flow, or a closed shunt's PPG and gastric varix. The run is armed by the change itself (ui/action/boot.ts,
// charts/evgraph/live.ts noteAround), from Watch a procedure, Treat or an order, so it is there whenever the card is opened; the card keeps the last one until the patient is changed. The card never
// changes size: before any procedure it draws the graph's empty box at the same height, with its words at the foot and Watch a procedure to press.
import { useSyncExternalStore, type ReactNode } from 'react';
import { EvGraphCard } from '../charts/evgraph/EvGraphCard.tsx';
import { aroundNow, onAround } from '../charts/evgraph/live.ts';
import { eventGraphOf } from '../charts/evgraph/model.ts';
import { AROUND_NONE, aroundWords } from './around-words.ts';
import { useWidgets } from './store.ts';

/** (the empty box is the stent's graph, the same size as every graph this card draws) */
const EMPTY = eventGraphOf({ procedure: 'tips', tiles: ['ppg', 'liver'] })!;

export function AroundPicture(): ReactNode {
  const now = useSyncExternalStore(onAround, aroundNow, aroundNow);
  const said = now ? aroundWords(now.kind) : AROUND_NONE;
  return (
    <>
      <EvGraphCard spec={now?.spec ?? EMPTY} before={now?.before ?? null} end={null} run={now?.run ?? null} />
      <div className="wg-actline">
        <span className="wg-actw wg-aw" aria-live="polite">
          <span aria-hidden="true">{aroundWords('brto')}</span><span>{said}</span>
        </span>
        {/* (a real button at the foot line's end, as the other cards' actions: it takes you to the card that plays one) */}
        <button type="button" className="btn primary sm wg-actb" onClick={() => useWidgets.getState().show('watch')}><span>Watch a procedure</span></button>
      </div>
    </>
  );
}
