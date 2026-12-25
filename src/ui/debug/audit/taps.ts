// ?audit: the rendered hit box of every control a finger or pointer can press, kept as the smallest seen per control over the whole walk
// (rule 3a; scripts/layout-check.mjs compares it with tests/tap-measured.json). Debug only: one read per step, never a frame.
import { srOnlyMemo } from '../sr-only.ts';

const ROLES = ['button', 'tab', 'switch', 'menuitem', 'menuitemradio', 'menuitemcheckbox', 'checkbox', 'radio', 'option', 'slider', 'link'];
const PRESSABLE = ['button, input, select, textarea, a[href], summary', ...ROLES.map((r) => `[role="${r}"]`)].join(', ');
/** Class names that say what a control is doing now, not which control it is. */
const STATE = /^(on|off|active|open|sel|selected|chosen|down|lit|busy|shown|hidden|full|glides|glide-gpu|seg-glide|is-.*|has-.*)$/;

const smallest = new Map<string, number>();

const classesOf = (el: Element): string => [...el.classList].filter((c) => !STATE.test(c)).sort().map((c) => `.${c}`).join('');
/** An id a person wrote (React's and numbered ids differ from run to run). */
const idOf = (el: Element): string => (/^[a-z][\w-]*$/i.test(el.id) && !/\d{2,}/.test(el.id) ? `#${el.id}` : '');

/** One name for a control, the same on every slide: itself, and where it stands when it has no id of its own. */
export function tapKey(el: Element): string {
  const tag = el.tagName.toLowerCase(), id = idOf(el);
  const own = `${tag}${id}${id ? '' : classesOf(el)}`;
  if (id) return own;
  for (let p = el.parentElement; p && p.tagName !== 'BODY'; p = p.parentElement) {
    const at = idOf(p) || classesOf(p);
    if (at) return `${at} ${own}`;
  }
  return own;
}

/** Read every control standing now and keep each one's shorter side, in px, when it is the smallest seen. A ring round a control is not counted. */
export function noteTaps(doc: Document = document, win: Window = window): void {
  // lint-ok layout-read: the audit reads the page once, on request, never in a frame
  const style = (el: Element) => win.getComputedStyle(el);
  const srOnly = srOnlyMemo(style);
  for (const el of Array.from(doc.querySelectorAll(PRESSABLE))) {
    if (el.closest('[inert], [aria-hidden="true"], [hidden], [data-debug], #boot, #preview-badge') || srOnly(el)) continue;
    const cs = style(el);
    // (a link inside a line of words is read, not pressed as a control)
    if (cs.visibility === 'hidden' || cs.pointerEvents === 'none' || (el.tagName === 'A' && cs.display === 'inline')) continue;
    let opacity = 1;
    for (let p: Element | null = el; p && opacity >= 0.3; p = p.parentElement) opacity *= parseFloat(style(p).opacity) || 0;
    if (opacity < 0.3) continue;
    // (a box or a radio is pressed through its label)
    const box = el.matches('input[type="checkbox"], input[type="radio"]') ? (el.closest('label') ?? el) : el;
    // lint-ok layout-read: the audit reads the page once, on request, never in a frame
    const r = box.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= win.innerWidth || r.top >= win.innerHeight) continue;
    const key = tapKey(el), side = Math.round(Math.min(r.width, r.height) * 10) / 10;
    const was = smallest.get(key);
    if (was === undefined || side < was) smallest.set(key, side);
  }
}

/** Every control seen so far with the smallest side it showed, and the floor of this screen. */
export function measuredTaps(win: Window = window): { floor: number; sides: Record<string, number> } {
  return { floor: win.matchMedia('(pointer: coarse)').matches ? 44 : 36, sides: Object.fromEntries([...smallest].sort(([a], [b]) => (a < b ? -1 : 1))) };
}
