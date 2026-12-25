// The case's guard on the page (docs/approved/play-the-case.md, screens mac-leave, phone-leave, phone-off): the question a course-changing step asks while a case plays, in the dialog shell
// (surface/Dialog.tsx; Stay is the default), and, once the case is left, the line over the play bar that keeps the way back. Both stay in the page and fade; neither blanks before it goes.
import { useRef } from 'react';
import { useGuard, stayInCase, leaveForStep, type Ask } from './guard.ts';
import { useCase } from './store.ts';
import { ActionRow, Button } from '../surface/Button.tsx';
import { Dialog } from '../surface/Dialog.tsx';
import { CASE_LINE_VARS, useReaderVars } from '../shell/foot-note.ts';
import { useMark } from '../shell/marks.ts';
import './guard.css';

/** "Draining fluid changes this patient's course." with Leave and Stay. Esc and a press outside are Stay, and Stay has the focus. */
export function CaseGuardDialog() {
  const ask = useGuard((s) => s.ask);
  const last = useRef<Ask | null>(null);
  // (kept while it fades out, so it never blanks first)
  if (ask) last.current = ask;
  const stay = useRef<HTMLButtonElement>(null);
  const w = (ask ?? last.current)?.words;
  return (
    <Dialog id="case-guard" size="s" open={!!ask} role="alertdialog" label={w?.title ?? ''} onCancel={() => { if (ask) stayInCase(); }} initialFocus={stay}
      className="sh-dialog sh-dialog--deck cs-guard">
      {w && <>
        <div className="cs-kicker">{w.kicker}</div>
        <h2>{w.title}</h2>
        <p>{w.body}</p>
        {w.keep && <p>{w.keep}</p>}
        <ActionRow>
          <Button kind="text" className="cs-leave" onClick={leaveForStep}>{w.leave}</Button>
          <Button kind="primary" ref={stay} onClick={stayInCase}>{w.stay}</Button>
        </ActionRow>
      </>}
    </Dialog>
  );
}

// (the runner is read when the button is pressed: a left case has loaded it already, and the boot entry stays without it)
const back = (): void => { void import('./run.ts').then((m) => m.backToCase()); };

/** "Your own course from Day 70 · Back to the case", over the play bar while the case is left. */
/** `away`: a talk is on, so the line gives way (it eases out with the rest, data-open; it is not the DOM's `hidden`). */
export function CaseOwnLine({ away }: { away: boolean }) {
  const left = useCase((s) => s.phase === 'left');
  const day = useCase((s) => s.leftDay);
  const kept = useRef<number | null>(null);
  const line = useRef<HTMLDivElement>(null);
  useReaderVars(line, CASE_LINE_VARS);   // (a docked card's height is written on the line, which stands above it, never on <html>: shell/foot-note.ts)
  // (the day stays while the line fades out)
  if (left && day != null) kept.current = day;
  const open = left && !away;
  useMark(line, '.sh-root', 'case-own', open);   // (guard.css reads the mark, not :has() on the root layer)
  return (
    <div ref={line} className="cs-own" data-glass data-open={open} role="group" aria-label="Your own course" inert={!open}>
      <span className="cs-own-w"><b>Your own course</b> from Day {Math.round(kept.current ?? 0)}</span>
      <Button kind="secondary" icon="chev-left" className="cs-own-back" onClick={back}>Back to the case</Button>
    </div>
  );
}
