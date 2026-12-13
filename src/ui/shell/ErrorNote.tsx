import { copyText } from './copy-text.ts';
import { useRef, useState } from 'react';
import { useCrashNet, dismissBroken, detailsNow } from '../../boot/crash-net.ts';
import { reloadKeepingState } from '../../boot/reload.ts';
import { ERROR_NOTE, feedbackEmail } from './words.ts';
import { Button } from '../surface/Button.tsx';
import { NOTE_VARS, useReaderVars } from './foot-note.ts';
import './shell.css';

/** The quiet recovery when errors no boundary sees have left the app broken (boot/crash-net.ts): a pill over the figure's note with Reload (back on the same talk or patient), Copy details and Keep going.
 *  Always mounted, so it fades in and out on opacity, never pops (the same pill as the lost-context note). */
export function ErrorNote() {
  const box = useRef<HTMLDivElement>(null);
  useReaderVars(box, NOTE_VARS);   // (a talk's note room is written on the note, never on <html>: foot-note.ts)
  const broken = useCrashNet((s) => s.broken);
  const [copied, setCopied] = useState(false);
  const email = feedbackEmail();   // (the address is in the build, never in the source: no address, no button)
  return (
    <div ref={box} className="sh-glnote sh-errnote" data-glass role="status" aria-live="polite"
      aria-hidden={!broken} inert={!broken} style={{ opacity: broken ? 1 : 0, pointerEvents: broken ? 'auto' : 'none' }}>
      <span>{ERROR_NOTE.text}</span>
      <Button kind="text" onClick={() => { void reloadKeepingState(); }}>{ERROR_NOTE.reload}</Button>
      <Button kind="text" quiet onClick={() => { void copyText(detailsNow(ERROR_NOTE.text)).then(setCopied); }}>{copied ? ERROR_NOTE.copied : ERROR_NOTE.copy}</Button>
      {email ? <Button kind="text" quiet onClick={() => { void import('./send-feedback.ts').then((m) => m.sendFeedback(email)); }}>{ERROR_NOTE.send}</Button> : null}
      <Button kind="text" quiet onClick={() => { setCopied(false); dismissBroken(); }}>{ERROR_NOTE.keep}</Button>
    </div>
  );
}
