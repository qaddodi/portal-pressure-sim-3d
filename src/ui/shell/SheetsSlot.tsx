// Where the shell mounts the sheets (the chunk itself: ui/shell/sheets-load.ts). Nothing here is on screen until a person opens it, so it comes in behind the first picture: when the cover has lifted
// and the page is quiet (the ladder's slot), or at once on the first touch, key or open sheet (a person never waits on a closed door). Save-Data pages read it on that first use only.
import { createElement, useEffect, useState } from 'react';
import { sheetsPart, loadSheets, slotStands, askedWord, holdSheets, sheetsFaultNote, type SheetsFault } from './sheets-load.ts';
import { clock } from '../../clock/frame.ts';
import { reloadKeepingState } from '../../boot/reload.ts';
import { reloadOnGoneChunk } from '../../boot/chunk-reload.ts';
import { waitCue, type Cue } from './wait-cue.ts';
import { useShell, anyShellPanel } from './store.ts';
import { useSelection } from '../action/selection.ts';
import { useDialogs } from '../deck/dialogs.ts';
import { useGuard } from '../case/guard.ts';
import { lowData } from '../../boot/data-saver.ts';
import { quietSlot } from '../../boot/warm.ts';

/** Whether anything the sheets draw is asked for: a sheet or a dialog named in the shell's state (a deep link, a key), a structure selected (its action card), a deck dialog, the case's guard. */
const asked = (): boolean => {
  const s = useShell.getState();
  return !!s.sheet || anyShellPanel(s) || !!s.dialog || !!useSelection.getState().sel || !!useDialogs.getState().dialog || !!useGuard.getState().ask;
};

export function SheetsSlot() {
  const [Ready, set] = useState(sheetsPart.get);
  // (the door: while this stands and the sheets are not in, a second tap on an opener keeps what the first asked for; shell/store.ts toggle)
  useEffect(() => { slotStands(true); return () => slotStands(false); }, []);
  // (a wait that ended in a fault: the cue is gone and words stand in its place, with the one button; `n` counts them, Try again clears `muted`)
  const [fault, setFault] = useState<{ n: number; muted: boolean; why: SheetsFault }>({ n: 0, muted: false, why: 'failed' });
  // (the note on screen about the wait: it goes once the sheets are in)
  const [shown] = useState(() => ({ id: 0 }));
  useEffect(() => { if (Ready && shown.id && useShell.getState().toast?.id === shown.id) useShell.getState().dismissToast(); }, [Ready]);
  // (the calm cue the app gives every wait it did not expect: a tap that has nothing to show yet says so after 300 ms, and goes when the sheet is up, or says why it will not come)
  useEffect(() => {
    if (Ready) return;
    let cue: Cue | null = null, stop: (() => void) | null = null;
    const sync = (): void => {
      if (asked() && !cue && !fault.muted) {
        cue = waitCue(askedWord(useShell.getState().sheet));
        stop = holdSheets({ load: loadSheets, after: (fn, ms) => clock.afterReal(fn, ms, 'sheets-stall'), cancel: (h) => clock.cancel(h as Parameters<typeof clock.cancel>[0]),
          onFault: (why) => setFault((f) => ({ n: f.n + 1, muted: true, why })) });
      } else if (!asked() && cue) { cue(); cue = null; stop?.(); stop = null; setFault((f) => (f.muted ? { ...f, muted: false } : f)); }
    };
    sync();
    const offs = [useShell.subscribe(sync), useSelection.subscribe(sync), useDialogs.subscribe(sync), useGuard.subscribe(sync)];
    return () => { for (const off of offs) off(); cue?.(); stop?.(); };
  }, [Ready, fault.muted]);
  // (the words: once per fault; offline, back online it asks again by itself)
  useEffect(() => {
    if (!fault.n || Ready) return;
    const online = typeof navigator === 'undefined' || navigator.onLine !== false;
    const note = sheetsFaultNote(fault.why, sheetsPart.failure(), online);
    const again = (): void => { setFault((f) => ({ ...f, muted: false })); };
    if (note.gone && reloadOnGoneChunk()) return;   // (the file is gone with the deploy: the newest build has it)
    useShell.getState().say(note.text, 'bad', note.again ? { label: 'Try again', run: again } : { label: 'Reload', run: () => { void reloadKeepingState(); } }, true);
    shown.id = useShell.getState().toast?.id ?? 0;
    addEventListener('online', again, { once: true });
    return () => removeEventListener('online', again);
  }, [fault.n, Ready]);
  useEffect(() => {
    if (Ready) return;
    let live = true;
    const go = (): void => { void loadSheets().then((ok) => { if (live && ok) set(() => sheetsPart.get()); }); };
    if (asked()) go();
    const ask = (): void => { if (asked()) go(); };
    const offs = [useShell.subscribe(ask), useSelection.subscribe(ask), useDialogs.subscribe(ask), useGuard.subscribe(ask)];
    const input = (): void => go();
    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    for (const e of events) addEventListener(e, input, { capture: true, passive: true, once: true });
    if (!lowData()) quietSlot(go);
    return () => { live = false; for (const off of offs) off(); for (const e of events) removeEventListener(e, input, { capture: true }); };
  }, [Ready]);
  return Ready ? createElement(Ready) : null;
}
