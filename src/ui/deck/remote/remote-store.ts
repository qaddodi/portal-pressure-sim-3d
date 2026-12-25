// What the talk's own screen knows of the iPhone remote: the code's address (null until the meeting point answers), whether the card was asked for, whether a phone is running
// the talk and which one holds it. `wanted`: the code has been asked for in this tab (kept over a reload, so a paired phone comes back).
import { create } from 'zustand';

const WANTED = 'pps-remote-wanted';
const wasWanted = (): boolean => { try { return sessionStorage.getItem(WANTED) === '1'; } catch { return false; } };

/** The phone that has the talk: which kind, and the time of day it joined. */
export interface Holder { pad: boolean; at: string }
/** `removed`: the code on the card is the one made when a phone was removed. `removals`: each press of Remove phone, for the computer's side to carry out. */
export const useRemote = create<{ url: string | null; on: boolean; asked: boolean; wanted: boolean; holder: Holder | null; removed: boolean; removals: number }>(() => (
  { url: null, on: false, asked: false, wanted: wasWanted(), holder: null, removed: false, removals: 0 }
));
/** The code is on the screen only when asked for (his card, 22 Dec): it is projected to the whole room. */
export const remoteAsk = (asked: boolean): void => {
  if (asked && !useRemote.getState().wanted) {
    try { sessionStorage.setItem(WANTED, '1'); } catch { /* (no storage: asked for as long as the page stays) */ }
    useRemote.setState({ wanted: true });
  }
  if (asked !== useRemote.getState().asked) useRemote.setState(asked ? { asked, removed: false } : { asked });
};
/** Whether the computer goes to the introduction service (another site): never before the code is asked for (About's Privacy page says so). */
export const remoteNeeded = (talk: boolean, linked: boolean): boolean => linked || (talk && useRemote.getState().wanted);
export const remoteHeld = (holder: Holder | null): void => useRemote.setState({ holder });
export const remoteRemove = (): void => useRemote.setState((s) => ({ removals: s.removals + 1, removed: true }));
export const remoteAddress = (url: string | null): void => { if (url !== useRemote.getState().url) useRemote.setState({ url }); };
export const remoteHeard = (on: boolean): void => { if (on !== useRemote.getState().on) useRemote.setState({ on }); };
