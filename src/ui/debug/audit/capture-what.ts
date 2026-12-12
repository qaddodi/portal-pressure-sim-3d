// What the capture takes, as the form's first row (the self-test panel's `?audit=here` and the Mac's outer capture bar): the slides of the talks, every history case played,
// or both. One segmented row in the
// look of "which slides" (capture-pick.ts); the choice is read when Capture is pressed.
import type { CaptureWhat } from './capture-cases-plan.ts';
import { ensureCaptureStyle } from './capture-style.ts';

const MODES: readonly (readonly [CaptureWhat, string])[] = [['slides', 'Slides'], ['cases', 'Every case'], ['both', 'Both']];

/** The row; `read()` is the choice now. `initial` is the starting one (an address that names cases starts on them). */
export function whatUi(doc: Document, initial: CaptureWhat): { el: HTMLElement; read(): CaptureWhat } {
  ensureCaptureStyle(doc);
  const el = doc.createElement('div'); el.style.cssText = 'flex:1 1 100%;margin:0 0 4px';
  const cap = doc.createElement('div'); cap.textContent = 'WHAT TO TAKE'; cap.style.cssText = 'font-size:12px;font-weight:600;letter-spacing:.04em;opacity:.6;margin:6px 0';
  const seg = doc.createElement('div'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'What to take'); seg.className = 'cap-segs';
  const hint = doc.createElement('div'); hint.style.cssText = 'font-size:12px;opacity:.6;margin:0 0 8px';
  const HINTS: Record<CaptureWhat, string> = {
    slides: 'The slides of the talks, as below.',
    cases: 'Plays every model patient\'s case with Play the case: every stop with its card, each Look closer here, one folder a case and a manifest.',
    both: 'The slides below, then every case played.',
  };
  let which: CaptureWhat = initial;
  const btns = MODES.map(([v, t]) => {
    const b = doc.createElement('button'); b.type = 'button'; b.textContent = t;
    b.className = 'cap-seg';
    b.onclick = () => { which = v; paint(); };
    seg.append(b); return [v, b] as const;
  });
  const paint = () => {
    for (const [v, b] of btns) {
      b.setAttribute('aria-pressed', String(v === which));
    }
    hint.textContent = HINTS[which];
  };
  paint();
  el.append(cap, seg, hint);
  return { el, read: () => which };
}
