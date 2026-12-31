import { useEffect } from 'react';
import { useUi } from '../ui-store.ts';
import { cardZoom } from '../cards/card-zoom.ts';
import { scopeLens } from '../scope/scope-tap.ts';
import { useShell, anyShellPanel } from '../shell/store.ts';
import { clickerKey, addDigit, DIGIT_MS, type ClickAct } from './clicker.ts';
import { stopTalk } from '../shell/talk.ts';
import { sceneApi } from '../../scene/api.ts';
import { advance } from '../cards/advance.ts';
import { openPresenterView, canPresenterView } from './presenter-link.ts';
import { W } from './words.ts';
import { createLaser, keepLaser, type Laser } from './laser.ts';
import { useRemote, remoteAsk } from './remote/remote-store.ts';
import { createFigureMover } from './figure-move.ts';
import './laser.css';

// (which controls keep Enter and the arrows: the gesture table, surface/gesture.ts)
const OWNERS = `${PRESSES}, [tabindex="0"]`;

// (whether the person is using the keyboard to move about, keys/tab-nav.ts: a press, touch or click turns it off, a Tab turns it on; a clicker's Space after a mouse click is still the talk's)

const toggleFull = () => {
  try { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.(); } catch { /* refused */ }
};

/** The clicker's keys (clicker.ts decides; this carries it out). While a sheet, a menu or a dialog is open its own keys win (Esc closes it first). */
export function useDeckInput() {
  useEffect(() => {
    let digits = '', timer: TimerId | undefined;
    // the laser is the talk's own: made with it, kept from slide to slide, put away under the black screen and when the talk ends (the ink-gl.js: active() is "a talk, not blacked")
    const laser = createLaser({ active: () => { const u = useUi.getState(); return !!u.deck && !u.black; } });
    keepLaser(laser);
    // (figure mode's glide: a new slide drops what was still owed, so it never carries over)
    const mover = createFigureMover(sceneApi, () => useShell.getState().say(W.figureHeld));
    const offPos = useUi.subscribe((st, prev) => {
      if (st.black && !prev.black) laser.set(false);
      if (st.pos !== prev.pos || st.deck !== prev.deck) mover.clear();
      if (st.figureKept !== prev.figureKept) useShell.getState().say(W.figureKept);
    });
    const clear = () => { digits = ''; clock.cancel(timer); };
    wireTabNav();
    const down = (e: KeyboardEvent) => {
      const ui = useUi.getState(), sh = useShell.getState();
      if (!ui.deck || !ui.stops.length) return;
      if (e.defaultPrevented) return;
      if (sh.dialog || sh.sheet || anyShellPanel(sh)) return;   // (a dialog or a sheet over the talk keeps its keys: Esc closes it rather than ending the talk)
      if (useDialogOpen()) return;
      // (the one dialog stack (the case guard, About, Reset) and any popup that keeps this key (the vessel list, the right-click menu, a slider's open − and +) are asked first:
      // their listeners are added after this one, so without the question the talk heard their keys first, I-02, I-29)
      if (keyIsAbove(e.key)) return;
      const t = e.target as HTMLElement | null;
      const ownsEnter = focusByKeyboard() && !!t?.closest?.(OWNERS) && !!t.matches?.(':focus-visible');
      const a = clickerKey(e, {
        digits, jumpOpen: ui.jump, wallet: !!ui.boxes.strip, controlOwnsEnter: ownsEnter, controlOwnsArrows: !!t?.closest?.(ARROW_KEYS),
        inField: keyTarget(t) === 'text' || keyTarget(t) === 'range', stops: ui.stops.length, figure: ui.figure,
      });
      if (!a) return;
      e.preventDefault(); e.stopImmediatePropagation();
      carryOut(a, ui, sh, laser, mover, { digits: () => digits, set: (d) => { digits = d; clock.cancel(timer); if (d) timer = clock.after(clear, DIGIT_MS); }, clear });
    };
    window.addEventListener('keydown', down, true);
    return () => { window.removeEventListener('keydown', down, true); clear(); offPos(); mover.dispose(); keepLaser(null); laser.dispose(); };
  }, []);
}

import { useDialogs } from './dialogs.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import { PRESSES, ARROW_KEYS, keyTarget } from '../surface/gesture.ts';
import { keyIsAbove } from '../surface/dialog-stack.ts';
import { focusByKeyboard, wireTabNav } from '../keys/tab-nav.ts';
import { escNow, isOver, closeEscStep } from '../keys/esc-now.ts';
const useDialogOpen = () => !!useDialogs.getState().dialog;

/**
 * The talk's Esc, in its order: the black screen, the enlarged card, the scope view, figure mode, then anything over the slide (Tests, Treat: keys/esc-now.ts,
 * the page's one order), an aside, and last the end. One Esc closes one thing.
 */
function talkEscape(ui: ReturnType<typeof useUi.getState>): void {
  if (ui.black) { ui.setBlack(false); return; }
  if (useRemote.getState().asked) { remoteAsk(false); return; }
  if (cardZoom.on) { void cardZoom.close(); return; }
  if (scopeLens.isOpen()) { scopeLens.close(); return; }
  if (ui.figure) { ui.setFigure(null); return; }
  const step = escNow();
  if (isOver(step, true)) closeEscStep(step); else if (ui.aside) ui.endAside(); else stopTalk();
}

/** V: figure mode on or off. It stays off, with a line saying so, where the camera is held (the catheter, two livers side by side). */
function figureMode(ui: ReturnType<typeof useUi.getState>, sh: ReturnType<typeof useShell.getState>): void {
  if (ui.figure) { ui.setFigure(null); return; }
  if (ui.black) return;
  if (!sceneApi.borrowFigure()) { sh.say(W.figureHeld); return; }
  const view = sceneApi.figureView;
  ui.setFigure(view === 'circuit' || view === 'sinusoid' ? 'flat' : 'turn');
}

type Digits = { digits(): string; set(v: string): void; clear(): void };
function carryOut(a: ClickAct, ui: ReturnType<typeof useUi.getState>, sh: ReturnType<typeof useShell.getState>, laser: Laser, mover: ReturnType<typeof createFigureMover>, d: Digits): void {
  switch (a.type) {
    case 'digit': { if (ui.figureKeeps()) break; const v = addDigit(d.digits(), a.digit); d.set(v); sh.say(W.slideNumber(v)); break; }
    case 'go': d.clear(); ui.go(Math.min(a.stop, ui.stops.length - 1)); break;
    // (in figure mode these still play a slide's own steps; the store keeps the slide)
    case 'move': if (a.to === 'next') advance(); else ui.move(a.to); break;
    case 'figure': figureMode(ui, sh); break;
    case 'nudge': mover.push(a); break;
    case 'swap': ui.swapWallet(); break;
    case 'black': ui.setBlack(); break;
    case 'fit': mover.clear(); sceneApi.refit(); break;
    case 'full': toggleFull(); break;
    case 'jump': if (!ui.figureKeeps()) ui.setJump(); break;
    case 'presenter': if (canPresenterView() && !openPresenterView()) sh.say(W.noNotesWindow, 'bad'); break;
    case 'laser': laser.toggle(); break;
    case 'remote': if (canPresenterView()) remoteAsk(!useRemote.getState().asked); break;
    case 'swallow': if (a.clear) d.clear(); break;
    // (the scope view shuts before the talk ends: it has no close button, 4 Dec)
    case 'escape': talkEscape(ui); break;
  }
}
