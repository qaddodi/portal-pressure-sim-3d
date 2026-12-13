// The two opt-in speed options of the static capture, as one setting: "Skip tucked views" (`&panels=expanded`) and "Fast quiet (experimental)" (`&quiet=stable`).
// Both are off unless asked for. The panel's two tick boxes (?audit and ?audit=here) and the address carry the same setting; the page that takes the pictures reads it from
// `AllUi.pace` (the panel's choice, ?audit=here) or from its own address (a capture frame, whose address the outer panel built with `paceQuery`).
import { flagValue, searchNow } from '../flags.ts';
import { ensureCaptureStyle } from './capture-style.ts';

export interface CapturePace {
  /** only the expanded view of a slide with two on a phone or tablet; a phone's sideways teaching and instrument views are both kept (`&panels=expanded`) */
  skipTucked: boolean;
  /** the final quiet timer is skipped when the layout converged and the page is idle (`&quiet=stable`) */
  fastQuiet: boolean;
}

export const PACE_OFF: CapturePace = Object.freeze({ skipTucked: false, fastQuiet: false });

/** The setting an address asks for. */
export const paceOfAddress = (search = searchNow()): CapturePace => ({
  skipTucked: flagValue('panels', search) === 'expanded', fastQuiet: flagValue('quiet', search) === 'stable',
});

/** The flags of a setting, for the address of a capture frame (empty when both are off). */
export const paceQuery = (p: CapturePace): string => `${p.skipTucked ? '&panels=expanded' : ''}${p.fastQuiet ? '&quiet=stable' : ''}`;

const ROWS: readonly { key: keyof CapturePace; label: string; hint: string }[] = [
  { key: 'skipTucked', label: 'Skip tucked views',
    hint: 'A phone or tablet slide with two views is taken once, expanded. Not a full baseline: the README says so.' },
  { key: 'fastQuiet', label: 'Fast quiet (experimental)',
    hint: 'Skips the last wait when the page is idle and its layout has not moved. Compare with a normal run before trusting the pictures.' },
];

/** Two tick boxes, both off unless the address asked for them. `read()` is the setting when Capture is pressed.
 *  `show(false)` hides the box when the run has no static method to speed up; `aside(true)` steps it away while a run is going. */
export function paceUi(doc: Document, initial: CapturePace = paceOfAddress()): { el: HTMLElement; read(): CapturePace; show(on: boolean): void; aside(on: boolean): void } {
  ensureCaptureStyle(doc);
  const el = doc.createElement('div'); el.style.cssText = 'flex:1 1 100%;margin:0 0 4px';
  const cap = doc.createElement('div'); cap.textContent = 'FASTER, WITH LESS COVERAGE'; cap.style.cssText = 'font-size:12px;font-weight:600;letter-spacing:.04em;opacity:.6;margin:6px 0';
  el.append(cap);
  const now: { -readonly [K in keyof CapturePace]: CapturePace[K] } = { ...initial };
  for (const r of ROWS) {
    const l = doc.createElement('label'); l.style.cssText = 'display:flex;gap:8px;align-items:baseline;font-size:14px;margin:0 0 2px';
    const c = doc.createElement('input'); c.type = 'checkbox'; c.checked = now[r.key];
    c.onchange = () => { now[r.key] = c.checked; };
    l.append(c, r.label); el.append(l);
    const h = doc.createElement('div'); h.textContent = r.hint; h.style.cssText = 'font-size:12px;opacity:.6;margin:0 0 6px 26px';
    el.append(h);
  }
  // (`shown`: this run has a static method to speed up; `away`: the form steps aside while a run is going)
  let shown = true, away = false;
  const paint = (): void => { el.hidden = !shown || away; };
  return { el, read: () => ({ ...now }), show: (on) => { shown = on; paint(); }, aside: (on) => { away = on; paint(); } };
}
