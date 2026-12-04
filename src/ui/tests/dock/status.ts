// The card's quiet status (2D dock.js updateHeader). The status is the model's state in two words: nothing while it runs, "Paused", or the day count once days have passed ("Day 41",
// "Paused · Day 41"). The Doppler's vessel is named once, by its own menu in the pane's head, never again beside the card's title (4 Dec 2026, his "no redundant headers", bug hunt W7).
// Made when the state or the day changes, never per frame.
import { useShell } from '../../shell/store.ts';

/** The words of the status (2D dayText and the Paused case). */
export function statusWords(running: boolean, day: number): string {
  return day > 0 ? (running ? `Day ${day}` : `Paused · Day ${day}`) : running ? '' : 'Paused';
}
export function useTestsStatus(): { text: string; state: 'live' | 'paused' } {
  const running = useShell((s) => s.transport.running), day = useShell((s) => s.transport.day);
  return { text: statusWords(running, day), state: running ? 'live' : 'paused' };
}
