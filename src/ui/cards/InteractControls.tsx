// The room's part of a slide that asks (decks/interact.ts), under the words of the slide's first card: pick one of the options, or slide to a guess and lock it in.
// Before and after the commit are drawn in the SAME place (stacked in one grid cell, the idle one hidden), so the card never changes size when the room commits (the rule for every card).
import { useEffect, useState } from 'react';
import { SliderRow } from '../controls/SliderRow.tsx';
import { Button } from '../surface/Button.tsx';
import type { Slide, Deck } from '../../decks/schema.ts';
import { wasRight } from '../../decks/interact.ts';
import { useInteract } from '../deck/interact-state.ts';
import { useUi } from '../ui-store.ts';
import { studyOfSlide } from './study-of.ts';
import { StudyResult } from './StudyAsk.tsx';

const num = (v: number, unit?: string): string => `${Math.round(v * 10) / 10}${unit ? ` ${unit}` : ''}`;

export function InteractControls({ slide, deck }: { slide: Slide; deck: Deck }) {
  const it = slide.interact!, key = `${deck.id}/${slide.id}`;
  const st = useInteract(), go = useUi((s) => s.go);
  useEffect(() => { useInteract.getState().open(key); }, [key]);
  const mine = st.key === key, done = mine && st.committed, answer = mine ? st.answer : null;
  const c = it.commit;
  const [guess, setGuess] = useState(c.kind === 'predict' ? (c.min + c.max) / 2 : 0);
  useEffect(() => { if (c.kind === 'predict') setGuess((c.min + c.max) / 2); }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  const right = done && wasRight(c, c.kind === 'predict' ? answer : answer);
  const commit = (a: number | null) => useInteract.getState().commit(key, a);
  const backAt = it.back ? deck.slides.findIndex((x) => x.id === it.back) : -1;
  // (a question that stands on a paper says the paper's finding once the room has committed, unless the slide wrote its own reveal: one source for the finding)
  const study = studyOfSlide(deck, slide), shows = !it.reveal && study, found = shows && !study.result ? study.found : null;
  const chosen = c.kind === 'choose' && answer != null ? c.options[answer] : null;
  const after = c.kind === 'predict' && c.answer != null ? `The paper found ${num(c.answer, c.unit)}.` : 'Press Next to see what the model gives.';
  const say = c.kind === 'choose' ? (chosen ? `${right ? 'Right. ' : 'Not quite. '}${chosen.why}` : '')
    : c.kind === 'predict' && answer != null ? `You said ${num(answer, c.unit)}. ${after}` : '';
  return (
    <div className="pz-int" role="group" aria-label="Your turn" data-kind={c.kind} data-done={done ? '' : undefined}>
      <div className="pz-int-stack">
        <div className="pz-int-ask" aria-hidden={done ? true : undefined} inert={done || undefined}>
          {c.kind === 'choose' ? (
            <div className="pz-ab pz-int-opts" role="group" aria-label="Choose one">
              {c.options.map((o, k) => <button key={k} type="button" className="pz-abb" data-audit-select="" data-on={answer === k ? '' : undefined} onClick={() => commit(k)}>{o.text}</button>)}
            </div>
          ) : null}
          {c.kind === 'predict' ? (
            <div className="pz-int-guess">
              <SliderRow name="Your guess" label={`Your guess for ${c.reading ?? 'the paper\'s number'}`} min={c.min} max={c.max} step={c.step ?? 1} value={guess}
                show={(x) => num(x, c.unit)} onValue={setGuess} />
            </div>
          ) : null}
          {/* (the question's one primary: Lock in under the guess) */}
          {c.kind === 'predict' ? <Button kind="primary" className="pz-int-go" onClick={() => commit(guess)}>Lock in</Button> : null}
        </div>
        {/* What each answer would say, drawn in the same cell and never seen: the cell stands as tall as the longest,
            so the card is measured at its final size and the answer never grows it, shrinks its words under 12 px
            or runs a long Back label off the screen (Ten years 2 and 18, Recompensation 7, 12 Dec). */}
        {c.kind === 'choose' ? c.options.map((o, k) => {
          const rt = wasRight(c, k);
          return (
            <div key={`size-${k}`} className="pz-int-said pz-int-sizer" aria-hidden="true" inert>
              <p className="pz-int-p">{`${rt ? 'Right. ' : 'Not quite. '}${o.why}`}</p>
              {it.reveal ? <p className="pz-int-p">{it.reveal}</p> : null}
              {shows && study.result ? <StudyResult study={study} /> : null}
              {found ? <p className="pz-int-p">{found}</p> : null}
              {!rt && backAt >= 0
                ? <Button kind="text" className="pz-int-back" tabIndex={-1}>{`Back to “${deck.slides[backAt]!.title}”`}</Button>
                : null}
            </div>
          );
        }) : null}
        <div className="pz-int-said" aria-hidden={done ? undefined : true} aria-live="polite" data-right={done && c.kind === 'choose' ? String(right) : undefined}>
          {c.kind === 'choose' && chosen ? <p className="pz-int-p">{say}</p> : null}
          {/* (a guess against a paper keeps its line from the start, so the finding under it does not move down when the room commits) */}
          {c.kind === 'predict' && (answer != null || c.answer != null) ? <p className="pz-int-p">{say || '\u00A0'}</p> : null}
          {it.reveal ? <p className="pz-int-p">{it.reveal}</p> : null}
          {shows && study.result ? <StudyResult study={study} /> : null}
          {found ? <p className="pz-int-p">{found}</p> : null}
          {done && !right && backAt >= 0 ? <Button kind="text" className="pz-int-back" onClick={() => go(backAt + 1)}>{`Back to “${deck.slides[backAt]!.title}”`}</Button> : null}
        </div>
      </div>
    </div>
  );
}
