import { copyText, copyTextLater } from './copy-text.ts';
import { useRef, useState } from 'react';
import { useCrashNet, dismissBroken, detailsNow } from '../../boot/crash-net.ts';
import { reloadKeepingState } from '../../boot/reload.ts';
import { ERROR_NOTE } from './words.ts';
import { Button } from '../surface/Button.tsx';
import { NOTE_VARS, useReaderVars } from './foot-note.ts';
import './shell.css';

/** The quiet recovery when errors no boundary sees have left the app broken (boot/crash-net.ts): a pill over the figure's note with Reload (back on the same talk or patient), Copy details and Keep going.
 *  Always mounted, so it fades in and out on opacity, never pops (the same pill as the lost-context note). */
export function ErrorNote() {
  const box = useRef<HTMLDivElement>(null);
  const broken = useCrashNet((s) => s.broken);
  useReaderVars(box, NOTE_VARS, broken);   // (a talk's note room is written on the note, never on <html>: foot-note.ts)
  const [copied, setCopied] = useState<'details' | 'report' | null>(null);
  const copyDetails = () => { void copyText(detailsNow(ERROR_NOTE.text)).then((ok) => setCopied(ok ? 'details' : null)); };
  const copyWholeReport = () => {
    const text = import('./copy-report.ts').then((m) => m.reportText());
    void copyTextLater(text).then((ok) => setCopied(ok ? 'report' : null));
  };
  return (
    <div ref={box} className="sh-glnote sh-errnote" data-glass role="status" aria-live="polite"
      data-unseen={!broken || undefined} aria-hidden={!broken} inert={!broken} style={{ opacity: broken ? 1 : 0, pointerEvents: broken ? 'auto' : 'none' }}>
      <span>{ERROR_NOTE.text}</span>
      <Button kind="text" onClick={() => { void reloadKeepingState(); }}>{ERROR_NOTE.reload}</Button>
      <Button kind="text" quiet onClick={copyDetails}>{copied === 'details' ? ERROR_NOTE.copied : ERROR_NOTE.copy}</Button>
      {/* (the report is made by a lazy chunk and handed over as it is made, so the copy still starts inside the tap) */}
      <Button kind="text" quiet onClick={copyWholeReport}>{copied === 'report' ? ERROR_NOTE.copied : ERROR_NOTE.report}</Button>
      <Button kind="text" quiet onClick={() => { setCopied(null); dismissBroken(); }}>{ERROR_NOTE.keep}</Button>
    </div>
  );
}
