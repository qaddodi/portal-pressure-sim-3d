// The page's keys, one handler: decideKey (keymap.ts) says what a press means; this carries it out. Esc closes one thing at a time:
// a dialog, then the open sheet, then the talk. An open dialog's Esc never reaches here: the dialog shell takes it first (surface/dialog-stack.ts), and the dialog step below
// goes through the same shell, so there is one way a dialog is cancelled.
import { focusByKeyboard, wireTabNav } from './tab-nav.ts';
import { useEffect } from 'react';
import { UI } from '../strings.generated.ts';
import { useShell, LENS_IDS, openGuide } from '../shell/store.ts';
import { useLens } from '../../scene/lenses/store.ts';
import { lensesFor } from '../../scene/lenses/in-view.ts';
import { sceneApi } from '../../scene/api.ts';
import { useSettings } from '../../state/settings.ts';
import { decideKey, stepSpeed, type KeyAction, type Target } from './keymap.ts';
import { runFeature } from '../shell/features.ts';
import { refitFigure, flipView, zoomFigure } from '../shell/view-actions.ts';
import { settle, setSpeed, step, togglePlay } from '../shell/transport.ts';
import { triggerCardVerb, cardIsOpen, removeFromCard } from '../action/card-keys.ts';
import { SETTLED, lensToast, speedToast } from '../shell/words.ts';
import { closeEscStep } from './esc-now.ts';
import { isPanel } from '../surface/kinds.ts';
import { dialogOpen, keyIsAbove } from '../surface/dialog-stack.ts';
import { talkOn } from '../../state/deck.ts';
import { isCaptureKey } from '../capture/capture-model.ts';
import { isRecordKey, recordAvailable, toggleRecording, warmRecording } from '../capture/record-model.ts';
import { clock } from '../../clock/frame.ts';
import { keyTarget } from '../surface/gesture.ts';

/** Which keys the focused element keeps: the gesture table's answer (surface/gesture.ts keyTarget), one for the page's keys and the talk's. */
export const targetOf = (el: EventTarget | null): Target => keyTarget(el as Element | null);

export function carryOut(a: KeyAction): void {
  const sh = useShell.getState();
  switch (a.type) {
    case 'search-toggle': sh.toggle('search'); break;
    case 'search-open': sh.open('search'); break;
    case 'close': closeEscStep(); break;   // (keys/esc-now.ts: the one order, escStep, and the one way it is carried out)
    case 'undo': runFeature('undo', UI.playbar.menu[2]); break;
    case 'redo': runFeature('redo', 'Redo'); break;
    case 'play-pause': togglePlay(); break;
    case 'step': step(); break;
    case 'speed': {
      const t = sh.transport;
      const to = stepSpeed(UI.playbar.speeds, UI.playbar.lapses.map((l) => l.days), { speed: t.speed, lapse: t.lapse }, a.dir);
      setSpeed(to.value, to.lapse);
      const long = UI.playbar.lapses.find((l) => l.days === to.value)?.long ?? '';
      sh.say(speedToast(to.lapse, long, to.value));
      break;
    }
    case 'zoom': if (a.dir === 'fit') refitFigure(); else zoomFigure(a.dir); break;
    case 'view-toggle': flipView(); break;
    case 'lens': {
      // (the lenses this view offers, lenses/in-view.ts: the L key never puts on a lens the view cannot draw)
      const ids = lensesFor(useShell.getState().view, LENS_IDS);
      if (ids.length < 2) break;
      const i = Math.max(0, ids.indexOf(useLens.getState().lens)), next = ids[(i + a.dir + ids.length) % ids.length]!;
      const l = UI.lenses.find((x) => x.id === next)!;
      sceneApi.setLens(next);
      sh.say(lensToast(l.name, l.note));
      break;
    }
    case 'settle': settle(); sh.say(SETTLED); break;
    case 'help': openGuide(talkOn() ? 'present' : null); break;   // (? in a talk opens the guide at While presenting)
    case 'tests': runFeature('tests', 'Tests'); break;
    case 'treat': runFeature('treat', 'Treat'); break;
    case 'compare': runFeature('compare', 'Compare'); break;
    case 'card-verb': triggerCardVerb(a.n); break;
    case 'card-remove': removeFromCard(); break;
    case 'ignore': break;
  }
}

export function useKeys() {
  useEffect(() => {
    // (the recording code comes in a moment after the first picture, so Option Shift R goes straight through inside the key press)
    const warm = clock.after(() => { void warmRecording(); }, 3000, 'record-warm');
    wireTabNav();
    // (the menus' slot holds a menu or the Chart; the Chart is a panel, so the page's keys and Cmd Z still work beside it, I-04)
    const down = (e: KeyboardEvent) => {
      if (isCaptureKey(e)) { e.preventDefault(); void import('../capture/capture.ts').then((m) => m.captureScreen()); return; }   // (Option Shift S: the screen as it is, the open sheet and all)
      if (isRecordKey(e) && recordAvailable()) { e.preventDefault(); void toggleRecording(); return; }   // (Option Shift R: start recording the window, or stop and save; only where the browser can)
      const sh = useShell.getState();
      const a = decideKey(e, { target: targetOf(e.target), searchOpen: sh.sheet === 'search', sheetOpen: (sh.sheet !== null && !isPanel(sh.sheet)) || sh.dialog !== null || dialogOpen(),
        keptByLayer: keyIsAbove(e.key), talk: talkOn(), keysOn: useSettings.getState().keys, inSinusoid: sh.view === 'sinusoid', cardOpen: cardIsOpen(), tabbed: focusByKeyboard() });
      if (!a) return;
      if (a.type === 'ignore') { if (a.prevent) e.preventDefault(); return; }
      if (a.type === 'play-pause' ? a.prevent : a.type === 'search-toggle' || a.type === 'search-open' || a.type === 'help' || a.type === 'zoom' || a.type === 'step' || (a.type === 'card-remove' && removeFromCard.available())) e.preventDefault();
      carryOut(a);
    };
    window.addEventListener('keydown', down);
    return () => { clock.cancel(warm); window.removeEventListener('keydown', down); };
  }, []);
}
