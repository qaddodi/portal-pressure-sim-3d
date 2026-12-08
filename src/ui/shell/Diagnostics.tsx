// Settings › Diagnostics: "Show frame rate" (a small counter in the bottom-left corner) and "Show frame breakdown" (the clock's frame times and who asked for frames, the
// same text ?perf shows). Both read the clock's own timings twice a second; neither draws per frame.
import { useEffect, useRef, useState } from 'react';
import { clock } from '../../clock/frame.ts';
import { useSettings } from '../../state/settings.ts';
import { perfText, watchForReport } from '../perf/mount.ts';
import { Button } from '../surface/Button.tsx';

const report = perfText;

/** Puts the text on the clipboard (the app's text is not selectable, so a Copy button is the only way out). Called straight from the tap, so Safari allows it. */
export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}

export function Diagnostics() {
  const fps = useSettings((s) => s.showFps), breakdown = useSettings((s) => s.showBreakdown);
  const [rate, setRate] = useState(0);
  const [text, setText] = useState('');
  const [copied, setCopied] = useState<'' | 'ok' | 'no'>('');
  const last = useRef({ n: 0, t: 0 });
  useEffect(() => {
    if (!fps && !breakdown) return;
    // (the report files a long gap under the GPU until the page's 4 ms block timer has run; ?perf alone started it, so a report copied from here said "not measured", 8 Dec)
    if (breakdown) watchForReport();
    last.current = { n: clock.stats().framesDrawn, t: clock.now() };
    const id = clock.every(() => {
      const n = clock.stats().framesDrawn, t = clock.now();
      setRate(Math.round(((n - last.current.n) * 1000) / Math.max(1, t - last.current.t)));
      last.current = { n, t };
      if (breakdown) setText(report());
    }, 500);
    return () => clock.cancel(id);
  }, [fps, breakdown]);
  return (
    <>
      {fps && <div className="fps-counter" aria-hidden="true" data-capture-skip=""><span className="fps-num">{rate}</span><span className="fps-unit">fps</span></div>}
      <div className="sh-diag" aria-hidden={!breakdown} data-capture-skip="">
        <div className="sh-diag-box" data-on={breakdown}>
          <Button kind="secondary" className="sh-diag-copy" tabIndex={breakdown ? 0 : -1}
            onClick={() => { void copyText(report()).then((ok) => { setCopied(ok ? 'ok' : 'no'); clock.after(() => setCopied(''), 1600, 'diag-copy'); }); }}>
            {copied === 'ok' ? 'Copied' : copied === 'no' ? 'Couldn’t copy' : 'Copy all'}
          </Button>
          <pre className="sh-diag-text">{text}</pre>
        </div>
      </div>
    </>
  );
}
