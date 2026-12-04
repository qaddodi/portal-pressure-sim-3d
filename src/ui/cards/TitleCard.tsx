import type { Deck } from '../../decks/schema.ts';
import { OBJECTIVES_HEAD, OBJECTIVES_TITLE, OUTLINE_HEAD, OUTLINE_TITLE, outlineOf } from '../../decks/outline.ts';

/** The opening card, as the 2D app's "Outline and objectives" slide: the talk's name, then its outline (a numbered run of sections) and what you can do by the end
 *  (ruled rows like the outline's, on the card itself: title card B, docs/approved/title-card.md). Whole it holds both; cut in two (a phone on its side) it is two cards,
 *  as a split slide is: the name and the Outline first, the Objectives second, each with its own heading and no page counter (no card pages; review 3 Dec Q8 (a)). Next goes on. */
export function TitleCard({ deck, page, pages }: { deck: Deck; page: number; pages: number }) {
  const whole = pages === 1, head = whole || page === 0, objectives = whole || page === pages - 1;
  const outline = outlineOf(deck);
  return (
    <>
      <div className="pz-ph">
        {head && <h1 className="pz-dtitle">{deck.title}</h1>}
        <h1 className="pz-h">{whole ? OUTLINE_TITLE : head ? OUTLINE_HEAD : OBJECTIVES_TITLE}</h1>
      </div>
      <div className="pz-outline">
        {head && (
          <section>
            {/* (whole, the card's heading already says "Outline and objectives": no "Outline" head under it, 4 Dec 2026, his "no redundant headers", W8b) */}
            <ol>{outline.map((k) => <li key={k}>{k}</li>)}</ol>
          </section>
        )}
        {objectives && deck.objectives.length > 0 && (
          <section className="pzo-obj">
            <h2 className="pz-sub">{OBJECTIVES_HEAD}</h2>
            <ul>{deck.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
          </section>
        )}
      </div>
    </>
  );
}
