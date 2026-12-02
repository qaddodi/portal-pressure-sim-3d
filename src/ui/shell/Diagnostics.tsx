// Settings › Diagnostics: "Show frame rate" (a small counter in the bottom-left corner) and "Show frame breakdown" (the clock's frame times and who asked for frames, the
// same text ?perf shows). Both read the clock's own timings twice a second; neither draws per frame.
import { useEffect, useRef, useState } from 'react';
import { clock } from '../../clock/frame.ts';
import { useSettings } from '../../state/settings.ts';
import { resolveLook } from '../../looks/looks.ts';
import { perfReport } from '../perf/report.ts';
import { Button } from '../surface/Button.tsx';
import { bootDigest } from '../../boot/digest.ts';

const report = () => perfReport(clock.stats(), { ua: navigator.userAgent, dpr: devicePixelRatio, size: `${innerWidth}×${innerHeight}`, look: resolveLook(useSettings.getState().look, matchMedia('(prefers-color-scheme: dark)').matches), hash: String(import.meta.env.VITE_BUILD ?? 'dev'), boot: bootDigest() });

/** Puts the text on the clipboard (the app's text is not selectable, so a Copy button is the only way out). Falls back to a hidden field where the async clipboard is refused. */
export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* (a page without the clipboard permission: the field below) */ }
  try {
    const f = document.createElement('textarea'); f.value = t; f.setAttribute('readonly', ''); f.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;font-size:16px';
    document.body.append(f); f.select(); const ok = document.execCommand('copy'); f.remove(); return ok;
  } catch { return false; }
}

export function Diagnostics() {
  const fps = useSettings((s) => s.showFps), breakdown = useSettings((s) => s.showBreakdown);
  const [rate, setRate] = useState(0);
  const [text, setText] = useState('');
  const [copied, setCopied] = useState<'' | 'ok' | 'no'>('');
  const last = useRef({ n: 0, t: 0 });
  useEffect(() => {
    if (!fps && !breakdown) return;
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
            {copied === 'ok' ? 'Copied' : copied === 'no' ? 'Could not copy' : 'Copy all'}
          </Button>
          <pre className="sh-diag-text">{text}</pre>
        </div>
      </div>
    </>
  );
}
