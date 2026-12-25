// What the talk's own screen knows of the iPhone remote: the code's address (null until the meeting point answers), whether the code was asked for, whether a phone is running
// the talk and whether one has ever linked. `wanted`: the code has been asked for in this tab (kept over a reload, so a paired phone comes back).
import { create } from 'zustand';

const WANTED = 'pps-remote-wanted';
const wasWanted = (): boolean => { try { return sessionStorage.getItem(WANTED) === '1'; } catch { return false; } };

export const useRemote = create<{ url: string | null; on: boolean; asked: boolean; linked: boolean; wanted: boolean; back: boolean }>(() => (
  { url: null, on: false, asked: false, linked: false, wanted: wasWanted(), back: false }
));
/** The code is on the screen only when asked for (his card, 22 Dec): it is projected to the whole room. */
export const remoteAsk = (asked: boolean): void => {
  if (asked && !useRemote.getState().wanted) {
    try { sessionStorage.setItem(WANTED, '1'); } catch { /* (no storage: asked for as long as the page stays) */ }
    useRemote.setState({ wanted: true });
  }
  if (asked !== useRemote.getState().asked) useRemote.setState({ asked });
};
/** Whether the computer goes to the introduction service (another site): never before the code is asked for (About's Privacy page says so). */
export const remoteNeeded = (talk: boolean, linked: boolean): boolean => linked || (talk && useRemote.getState().wanted);
export const remoteLinked = (): void => { if (!useRemote.getState().linked) useRemote.setState({ linked: true }); };
export const remoteAddress = (url: string | null): void => { if (url !== useRemote.getState().url) useRemote.setState({ url }); };
/** The phone on the line is the one from before a reload: the code can still be shown, for another to take over. */
export const remoteBack = (back: boolean): void => { if (back !== useRemote.getState().back) useRemote.setState({ back }); };
export const remoteHeard = (on: boolean): void => { if (on !== useRemote.getState().on) useRemote.setState({ on }); };
