import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { caseOf, type Deck, type Slide } from '../../decks/schema.ts';
import { useUi } from '../ui-store.ts';
import { centredBox } from '../layout/plan.ts';
import { sentences } from './pages.ts';
import { glueShort } from '../text/glue-short.ts';
import { InteractControls } from './InteractControls.tsx';
import { StudyAsk } from './StudyAsk.tsx';
import { studyOfSlide } from './study-of.ts';
import { studyKicker } from '../../decks/study.ts';
import { Line } from './Line.tsx';

/** A case's words as they print: a text with a reading's brace is typeset by the line's own setter (the reading's number, its unit glued); one without is the text as it stands. */
const words = (t: string, read: (k: string, at?: string) => number | null | undefined): ReactNode => (/\{[^}]+\}/.test(t) ? <Line text={t} read={read} still /> : t);

/** The patient the slide starts with, on a card of its own before the slide's words (the 2D deck's "Case"). Its readings are braces like the line's ({plt}, {lsm@start}) and print the
 *  model's numbers for the slide, so the case and the figure cannot disagree (owner's ruling H1, 14 Dec 2026: "Words read the model"); they printed as braces ("Platelets are {plt}"). */
export function CaseCard({ slide, deck, read }: { slide: Slide; deck: Deck; read: (k: string, at?: string) => number | null | undefined }) {
  // (a question that stands on a paper: its year and journal are the kicker, who and what was counted stand over the question; the finding is held for the slide that follows)
  const study = slide.interact ? studyOfSlide(deck, slide) : null;
  const c = caseOf(slide) ?? { kicker: 'Case', text: '' };
  const text = glueShort(sentences(c.text).join(' '));
  const mark = useRef<HTMLSpanElement>(null);
  const vp = useUi((s) => s.vp);
  // The ease below is a judgement of the words' height, and that is its font's: made in the fallback font it stands wrong when the real one arrives (the
  // card is measured and let in only after the fonts, but this ran once, at mount:
  // the case stood at a size chosen for narrower letters and its last line was cut, 05.2.1 of capture 3531bdfa). It is judged again when the fonts are in.
  const [fonts, setFonts] = useState(() => typeof document === 'undefined' || !document.fonts || document.fonts.status === 'loaded');
  useEffect(() => { if (!fonts) void document.fonts.ready.then(() => setFonts(true)); }, [fonts]);
  // 2D (presenter-case.js cardUp): the words run 2.5x the teaching card's (2x on a phone) and ease down, a tenth at a time, only as far as the card's room needs, never under 1.2x
  useLayoutEffect(() => {
    const inner = mark.current?.parentElement, card = inner?.parentElement;
    if (!inner || !card) return;
    card.style.removeProperty('--case-k');
    const cs = getComputedStyle(card), pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0), room = centredBox(vp, 'case').maxH;
    for (let k = parseFloat(cs.getPropertyValue('--case-max')) || 2.5; k > 1.2 && inner.getBoundingClientRect().height + pad + 2 > room; k -= 0.1) card.style.setProperty('--case-k', k.toFixed(1));
  }, [slide.id, text, vp.w, vp.h, fonts]);
  return (
    <>
      <span ref={mark} className="pz-site pz-case-tag">{study ? studyKicker(study) : c.kicker}</span>
      {study ? <StudyAsk study={study} /> : null}
      <p className="pz-case-p">{words(text, read)}</p>
      {slide.caseQ ? <p className="pz-case-p pz-case-q">{words(glueShort(slide.caseQ), read)}</p> : null}
      {slide.interact && deck ? <InteractControls slide={slide} deck={deck} /> : null}
    </>
  );
}
