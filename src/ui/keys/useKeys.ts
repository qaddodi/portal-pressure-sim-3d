// The page's keys, one handler: decideKey (keymap.ts, the 2D app's rules) says what a press means; this carries it out. Esc closes one thing at a time:
// a dialog, then the open sheet, then the talk. An open dialog's Esc never reaches here: the dialog shell takes it first (surface/dialog-stack.ts), and the dialog step below
// goes through the same shell, so there is one way a dialog is cancelled.
import { focusByKeyboard, wireTabNav } from './tab-nav.ts';
import { useEffect } from 'react';
import { UI } from '../strings.generated.ts';
import { useShell, LENS_IDS, anyShellPanel, openGuide } from '../shell/store.ts';
import { useLens } from '../../scene/lenses/store.ts';
import { lensesFor } from '../../scene/lenses/in-view.ts';
import { sceneApi } from '../../scene/api.ts';
import { useSettings } from '../../state/settings.ts';
import { decideKey, stepSpeed, type KeyAction, type Target } from './keymap.ts';
import { runFeature } from '../shell/features.ts';
import { refitFigure, flipView, zoomFigure, goToView } from '../shell/view-actions.ts';
import { settle, setSpeed, step, togglePlay } from '../shell/transport.ts';
import { useTreat } from '../treat/store.ts';
import { useSelection, selectStructure } from '../action/selection.ts';
import { triggerCardVerb, cardIsOpen, removeFromCard } from '../action/card-keys.ts';
import { SETTLED, lensToast, speedToast } from '../shell/words.ts';
import { useTests } from '../tests/store.ts';
import { escStep } from './escape.ts';
import { panelOrder, closeNewestShellPanel } from '../surface/wire.ts';
import { isPanel } from '../surface/kinds.ts';
import { dialogOpen, cancelTopDialog } from '../surface/dialog-stack.ts';
import { talkOn } from '../../state/deck.ts';
import { isCaptureKey } from '../capture/capture-model.ts';
import { isRecordKey, recordAvailable, toggleRecording, warmRecording } from '../capture/record-model.ts';
import { clock } from '../../clock/frame.ts';
import { keyTarget } from '../surface/gesture.ts';

/** Which keys the focused element keeps: the gesture table's answer (surface/gesture.ts keyTarget), one for the page's keys and the talk's. */
export const targetOf = (el: EventTarget | null): Target => keyTarget(el as Element | null);

/** For Esc: whether a menu or a panel of the shell is up (`sheet`: the menus' slot, History, Compare, Why), whether that is a panel rather than a menu, and which panel is
 *  newest of the right column (surface/wire.ts usePanelOrder). */
function escPanels(sh: ReturnType<typeof useShell.getState>): { sheet: boolean; sheetPanel: boolean; newest: 'sheet' | 'treat' | 'tests' | null } {
  const right = panelOrder().filter((p) => p !== 'action'), last = right[right.length - 1] ?? null;
  return { sheet: !!sh.sheet || anyShellPanel(sh), sheetPanel: !sh.sheet || isPanel(sh.sheet), newest: last === 'treat' || last === 'tests' ? last : last ? 'sheet' : null };
}

export function carryOut(a: KeyAction): void {
  const sh = useShell.getState();
  switch (a.type) {
    case 'search-toggle': sh.toggle('search'); break;
    case 'search-open': sh.open('search'); break;
    case 'close': {
      const tests = useTests.getState();
      const step = escStep({ dialog: dialogOpen() || !!sh.dialog, testsOpen: tests.open, testsFocus: tests.open && tests.state === 'focus', treatOpen: useTreat.getState().open,
        sinusoid: sh.view === 'sinusoid', selection: !!useSelection.getState().sel, talk: talkOn(), toast: !!sh.toast, ...escPanels(sh) });
      if (step === 'dialog') { if (!cancelTopDialog('esc')) useShell.setState({ dialog: null }); }
      // (a menu first; with none, the newest of the shell's panels)
      else if (step === 'sheet') { if (sh.sheet && !isPanel(sh.sheet)) sh.close(); else closeNewestShellPanel(); }
      else if (step === 'tests-focus' || step === 'tests') tests.back();   // (the Tests card; its Why? is the shared sheet above, closed first)
      else if (step === 'treat') useTreat.getState().setOpen(false);
      else if (step === 'toast') sh.dismissToast();
      else if (step === 'selection') selectStructure(null);
      else if (step === 'sinusoid') goToView('lobule');   // (2D: Esc in the sinusoid backs out to the lobule)
      // (a talk ends only by its own Esc, deck/clicker.ts, in its order: the black screen, then the enlarged card, then the end. An Esc that reached here was a control's, I-03)
      else if (step === 'talk') break;
      break;
    }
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
    case 'help': openGuide(talkOn() ? 'present' : null); break;   // (2D: ? in a talk opens the guide at While presenting)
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
        talk: talkOn(), keysOn: useSettings.getState().keys, inSinusoid: sh.view === 'sinusoid', cardOpen: cardIsOpen(), tabbed: focusByKeyboard() });
      if (!a) return;
      if (a.type === 'ignore') { if (a.prevent) e.preventDefault(); return; }
      if (a.type === 'play-pause' ? a.prevent : a.type === 'search-toggle' || a.type === 'search-open' || a.type === 'help' || a.type === 'zoom' || a.type === 'step' || (a.type === 'card-remove' && removeFromCard.available())) e.preventDefault();
      carryOut(a);
    };
    window.addEventListener('keydown', down);
    return () => { clock.cancel(warm); window.removeEventListener('keydown', down); };
  }, []);
}
