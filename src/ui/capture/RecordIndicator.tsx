// Record window's mark while it records: the stop button beside the Settings gear (a ring with a square in it, pulsing red; it may be in the video). Nothing is drawn when nothing records.
import { RECORD } from '../shell/words.ts';
import { Icon } from '../shell/icons.tsx';
import { useRecording, toggleRecording } from './record-model.ts';
import { Control } from '../surface/Button.tsx';
import './record.css';

/** A ring with a square in it (the recorder's stop): the family's `stop`, the same glyph as the menu's Stop recording row (icon fixes sheet, 3 Dec 2026, card 5). */
const StopMark = () => <Icon n="stop" className="rec-mark" />;

/** The stop button: nothing unless a recording is running. `tab`: the thumb bar's tab with its word under it; otherwise a round icon button like the Settings gear's. */
export function RecordStop({ tab = false }: { tab?: boolean }) {
  const on = useRecording((s) => s.phase === 'recording');
  if (!on) return null;
  const press = () => { void toggleRecording(); };
  return tab
    ? <Control className="nb-tab rec-stop" aria-label={RECORD.stopButton} title={RECORD.stopHint} onClick={press}><StopMark /><span className="nb-l">Stop</span></Control>
    : <Control className="ib rec-stop" aria-label={RECORD.stopButton} title={RECORD.stopHint} onClick={press}><StopMark /></Control>;
}

/** True while the stop button is on screen (the presenter pill makes room for it). */
export const useRecordingNow = (): boolean => useRecording((s) => s.phase === 'recording');
