// The clicker's keys, one pure decision (the presenter's onKey): a clicker sends arrows, Page Up and Down, Enter, Space, B or . and F5. A number then Enter jumps to that slide; G opens the
// slide list; 0 (no number begun) brings a zoomed figure home to the slide's frame;
// B, . or W blacks the screen; F is full screen; P the presenter view; L the laser; R the phone remote's code; Esc puts the black screen away, then the list, then ends the talk.
// A control the keyboard reached with Tab keeps its own Enter and Space (a clicker's Space after a mouse click is still the talk's).

import { letterOf } from '../keys/keymap.ts';

export const DIGIT_MS = 2500;
export const DIGITS_MAX = 3;

export type ClickAct =
  | { type: 'digit'; digit: string }
  | { type: 'go'; stop: number }
  | { type: 'move'; to: 'next' | 'back' | 'first' | 'last' }
  | { type: 'swap' }
  | { type: 'black' } | { type: 'full' } | { type: 'jump' } | { type: 'laser' } | { type: 'presenter' } | { type: 'remote' }
  | { type: 'escape' }
  /** V: figure mode on, or off (docs/approved/figure-mode.md) */
  | { type: 'figure' }
  /** a key that moves the figure in figure mode; `held`: the key's own repeat */
  | { type: 'nudge'; dir: 'left' | 'right' | 'up' | 'down' | 'in' | 'out'; slide: boolean; held: boolean }
  /** the 0 key with no slide number begun: the hand's look closer comes home to the slide's own frame (free play's 0, camera audit F3) */
  | { type: 'fit' }
  /** the key is the talk's and does nothing (a held key, the app's own N and S, F5); `clear`: a slide number that names no slide is dropped */
  | { type: 'swallow'; clear?: true };

export interface ClickCtx {
  /** what is typed of a slide number */
  digits: string;
  /** the slide list is open (it has its own keys) */
  jumpOpen: boolean;
  /** the wallet is on (a screen too short for both cards): Up and Down change the card */
  wallet: boolean;
  /** the focused control uses Enter and Space itself (reached by Tab) */
  controlOwnsEnter: boolean;
  /** the focused control uses the arrows (a field, a slider, a menu) */
  controlOwnsArrows: boolean;
  /** a field has the key */
  inField: boolean;
  /** the number of stops, for End */
  stops: number;
  /** figure mode is on; 'flat': the view cannot turn, so the arrows slide it */
  figure?: 'turn' | 'flat' | null;
}

export interface ClickEv { key: string; /** the key's place on the board: on an Arabic or Russian layout the key in L's place is still the laser (keys/keymap.ts letterOf) */ code?: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; repeat?: boolean; shiftKey?: boolean; isComposing?: boolean }

/** What a key does in a talk, or null when it is not the talk's. */
export function clickerKey(e: ClickEv, c: ClickCtx): ClickAct | null {
  // Holding a clicker button sends one command. A field or list keeps its own repeating keys.
  const action = clickerAction(e, c);
  return e.repeat && action && action.type !== 'nudge' ? { type: 'swallow' } : action;
}

function clickerAction(e: ClickEv, c: ClickCtx): ClickAct | null {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return null;
  const k = e.key, lk = k.length === 1 ? letterOf({ key: k, code: e.code ?? '' }) : k;
  if (c.jumpOpen) {
    if (k === 'Escape' || lk === 'g') return { type: 'jump' };
    return null;   // (Up and Down move the list's focus, Enter and Space press a title, Tab moves as usual: the list's own keys)
  }
  // (Esc is the talk's even from a field or a slider: black, then enlarged, then end. A popup or a slider's − and + that keep Esc were asked first, useDeckInput)
  if (k === 'Escape') return { type: 'escape' };
  if (c.inField) return null;
  if (c.controlOwnsEnter && (k === 'Enter' || k === ' ') && !(k === 'Enter' && c.digits)) return null;
  if (c.figure) {
    const dir = FIGURE_DIR[k];
    if (dir && !(c.controlOwnsArrows && k.startsWith('Arrow'))) return { type: 'nudge', dir, slide: !!e.shiftKey || c.figure === 'flat', held: !!e.repeat };
  }
  // (a slide number never starts with 0, so a 0 that begins none is free play's 0: the figure comes home to the slide's frame; after a digit it is a digit)
  if (k === '0' && !c.digits) return { type: 'fit' };
  if (/^[0-9]$/.test(k)) return { type: 'digit', digit: k };
  if (k === 'Enter' && c.digits) { const n = Number(c.digits); return n >= 1 ? { type: 'go', stop: n - 1 } : { type: 'swallow', clear: true }; }
  // (a control that moves with the arrows, a tab strip, a list or a slider the keyboard is on, keeps Left, Right, Home, End and the Page keys: they never turn a slide under it, I-02)
  if (c.controlOwnsArrows && /^(Arrow(Left|Right)|Home|End|Page(Up|Down))$/.test(k)) return null;
  if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') return { type: 'move', to: 'next' };
  if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') return { type: 'move', to: 'back' };
  if (k === 'Home') return { type: 'move', to: 'first' };
  if (k === 'End') return { type: 'move', to: 'last' };
  if ((k === 'ArrowUp' || k === 'ArrowDown') && c.wallet && !c.controlOwnsArrows) return { type: 'swap' };
  if (lk === 'b' || k === '.' || lk === 'w') return { type: 'black' };
  if (lk === 'f') return { type: 'full' };
  if (lk === 'g') return { type: 'jump' };
  if (lk === 'l') return { type: 'laser' };
  if (lk === 'p') return { type: 'presenter' };
  if (lk === 'r') return { type: 'remote' };
  if (lk === 'v') return { type: 'figure' };
  if (lk === 'n' || lk === 's' || k === 'F5') return { type: 'swallow' };   // (the app's own N and S stay off while presenting; a clicker's "start show" never reloads the page)
  return null;
}

const FIGURE_DIR: Partial<Record<string, 'left' | 'right' | 'up' | 'down' | 'in' | 'out'>> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '=': 'in', '+': 'in', '-': 'out', _: 'out',
};

/** The digits typed so far with one more (the last three). */
export const addDigit = (digits: string, d: string): string => (digits + d).slice(-DIGITS_MAX);
