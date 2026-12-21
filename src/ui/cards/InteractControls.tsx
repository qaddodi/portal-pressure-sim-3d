// The room's part of a slide that asks (decks/interact.ts), under the words of the slide's first card: pick one of the options, or slide to a guess and lock it in.
// Before and after the commit are drawn in the SAME place (stacked in one grid cell, the idle one hidden), so the card never changes size when the room commits (the rule for every card).
// A choice (his pick "Fix as mocked", 12 Dec 2026, /mnt/project-files/mcq-fix-12dec/): a ruled list of answers, A to D, each row the card's width, that STAYS after the tap:
// the pick in 600 (its letter kept: the X only closes, docs/approved/buttons.md), the right answer with the family's check, the rest quiet;
// under it "Right." or "Not quite. The answer is B." and that option's own reason, and the way back. The room for the longest reason is kept from the start
// (every option's reason is laid in one grid cell, only the chosen one seen), so the card does not grow when the room commits.
import { useEffect, useState, type CSSProperties } from 'react';
import { SliderRow } from '../controls/SliderRow.tsx';
import { Button, Control } from '../surface/Button.tsx';
import type { Slide, Deck } from '../../decks/schema.ts';
import { wasRight } from '../../decks/interact.ts';
import { useInteract } from '../deck/interact-state.ts';
import { useUi } from '../ui-store.ts';
import { studyOfSlide } from './study-of.ts';
import { drawTotal } from '../../decks/study.ts';
import { StudyResult } from './StudyAsk.tsx';
import { StudyScale } from './StudyScale.tsx';
import { lettered, splitAnswer } from './study-scale.ts';
import { Icon } from '../shell/icons.tsx';

const LETTERS = 'ABCD';
const num = (v: number, unit?: string): string => `${Math.round(v * 10) / 10}${unit ? ` ${unit}` : ''}`;

/** A tile's words: the number large and its unit small; the button's text stays the option's whole text ("8 mmHg"), the unit kept for a reader when the tile hides it. */
function TileText({ text }: { text: string }) {
  const { num, unit } = splitAnswer(text);
  return <span className="pz-int-t"><b className="pz-int-n">{num}</b>{unit ? <>{' '}<span className="pz-int-u">{unit}</span></> : null}</span>;
}

export function InteractControls({ slide, deck }: { slide: Slide; deck: Deck }) {
  const it = slide.interact!, key = `${deck.id}/${slide.id}`;
  const st = useInteract(), go = useUi((s) => s.go);
  useEffect(() => { useInteract.getState().open(key); }, [key]);
  const mine = st.key === key, done = mine && st.committed, answer = mine ? st.answer : null;
  const c = it.commit;
  const [guess, setGuess] = useState(c.kind === 'predict' ? (c.min + c.max) / 2 : 0);
  useEffect(() => { if (c.kind === 'predict') setGuess((c.min + c.max) / 2); }, [key]);
  const right = done && wasRight(c, c.kind === 'predict' ? answer : answer);
  const commit = (a: number | null) => useInteract.getState().commit(key, a);
  const backAt = it.back ? deck.slides.findIndex((x) => x.id === it.back) : -1;
  // (a question that stands on a paper says the paper's finding once the room has committed, unless the slide wrote its own reveal: one source for the finding)
  const study = studyOfSlide(deck, slide), shows = !it.reveal && study, found = shows && !study.result ? study.found : null;
  const chosen = c.kind === 'choose' && answer != null ? c.options[answer] : null;
  // (answers that are numbers on the paper's scale stand as tiles in a row, each joined to its place on the scale: his 21 Dec pick of mocks 21 and 58)
  const tiles = !!(study?.draw && c.kind === 'choose' && lettered(study.draw, c.options.map((o) => o.text)));
  const after = c.kind === 'predict' && c.answer != null ? `The paper found ${num(c.answer, c.unit)}.` : 'Press Next to see what the model gives.';
  const say = c.kind === 'predict' && answer != null ? `You said ${num(answer, c.unit)}. ${after}` : '';
  const rightAt = c.kind === 'choose' ? c.options.findIndex((o) => o.right) : -1;
  // (what the card says for option k: its verdict, then its own authored reason. One <p>, so the first line of the reveal is that option's whole feedback: capture-choices.ts feedbackProblem)
  const verdict = (k: number): string => (c.kind === 'choose' && c.options[k]?.right ? 'Right.' : `Not quite. The answer is ${LETTERS[rightAt]}.`);
  const backTo = backAt >= 0 ? `Back to “${deck.slides[backAt]!.title}”` : '';
  // (the chosen option's feedback first, then the others as quiet sizers in the same cell: the room is the longest one's from the start)
  const order = c.kind === 'choose' ? (chosen && answer != null ? [answer, ...c.options.map((_, k) => k).filter((k) => k !== answer)] : c.options.map((_, k) => k)) : [];
  return (
    <div className="pz-int" role="group" aria-label="Your turn" data-kind={c.kind} data-done={done ? '' : undefined}>
      {/* (the answers stand before and after the tap; once the room has committed they are inert, so neither a person nor the capture presses one over the first answer) */}
      {c.kind === 'choose' ? (
        <>
        {/* (the scale's name over the tiles on a narrow card, where they stand above the axis; on a wide card the scale's own name stands over its axis) */}
        {tiles && study?.draw ? <p className="pz-study-over" aria-hidden="true">{study.draw.scale.title}</p> : null}
        <div className="pz-ab pz-int-opts" role="group" aria-label="Choose one" inert={done || undefined} data-tiles={tiles ? '' : undefined}
          style={tiles ? ({ '--n': c.options.length } as CSSProperties) : undefined}>
          {c.options.map((o, k) => (
            <Control key={k} type="button" className="pz-abb" data-audit-select="" data-on={answer === k ? '' : undefined}
              data-mark={!done ? undefined : k === rightAt ? 'right' : k === answer ? 'pick' : undefined} onClick={() => commit(k)}>
              {/* (the letter is the stylesheet's, from data-l, so the option's words stay its whole text: the capture names a choice by its text, capture-model.ts choiceName) */}
              <span className="pz-int-l" aria-hidden="true"><span className="pz-int-ch" data-l={LETTERS[k]} /><Icon n="check" className="pz-int-ok" /></span>
              {tiles ? <TileText text={o.text} /> : <span className="pz-int-t">{o.text}</span>}
            </Control>
          ))}
        </div>
        </>
      ) : null}
      {/* (a paper's numbers drawn: the axis stands empty while the room is asked and fills once it has answered, in this one place, so the card keeps its size) */}
      {study?.draw && c.kind === 'choose' ? (
        <div className="pz-study-side">
          <StudyScale draw={study.draw} done={!!done} options={c.options.map((o) => o.text)} />
          <p className="pz-study-method pz-study-foot" aria-hidden="true"><span className="pz-study-cap">Counted</span>{study.counted}</p>
        </div>
      ) : null}
      <div className="pz-int-stack">
        <div className="pz-int-ask" aria-hidden={done ? true : undefined} inert={done || undefined}>
          {/* (what the paper counted, while the room chooses; the verdict takes its place, so the card does not change size) */}
          {study?.draw && c.kind === 'choose' ? (
            <p className="pz-study-foot">
              <span className="pz-study-cap">Counted</span>{study.counted}
              {tiles ? <span className="pz-study-ofn"> {drawTotal(study.draw)} {study.draw.of}.</span> : null}
            </p>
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
        <div className="pz-int-said" aria-hidden={done ? undefined : true} aria-live="polite" data-right={done && c.kind === 'choose' ? String(right) : undefined}>
          {c.kind === 'choose' ? (
            <div className="pz-int-fbs">
              {order.map((k) => (
                <div key={k} className="pz-int-fb" data-on={done && k === answer ? '' : undefined} aria-hidden={done && k === answer ? undefined : true}>
                  <p className="pz-int-p"><b className="pz-int-v">{verdict(k)}</b>{' '}{c.options[k]!.why}</p>
                  {k !== rightAt && backAt >= 0 ? (
                    done && k === answer
                      ? <Button kind="text" icon="chev-left" className="pz-int-back" aria-label={backTo} onClick={() => go(backAt + 1)}>{backTo}</Button>
                      : <span className="pz-int-back pz-int-back-room">{backTo}</span>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
          {/* (a guess against a paper keeps its line from the start, so the finding under it does not move down when the room commits) */}
          {c.kind === 'predict' && (answer != null || c.answer != null) ? <p className="pz-int-p">{say || '\u00A0'}</p> : null}
          {it.reveal ? <p className="pz-int-p">{it.reveal}</p> : null}
          {shows && study.result ? <StudyResult study={study} /> : null}
          {found ? <p className="pz-int-p">{found}</p> : null}
        </div>
      </div>
    </div>
  );
}
