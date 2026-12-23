// What the talk's own screen knows of the iPhone remote: the code's address (null until the meeting point answers), whether the code was asked for, whether a phone is running
// the talk and whether one has ever linked.
import { create } from 'zustand';

export const useRemote = create<{ url: string | null; on: boolean; asked: boolean; linked: boolean }>(() => ({ url: null, on: false, asked: false, linked: false }));
/** The code is on the screen only when asked for (his card, 22 Dec): it is projected to the whole room. */
export const remoteAsk = (asked: boolean): void => { if (asked !== useRemote.getState().asked) useRemote.setState({ asked }); };
export const remoteLinked = (): void => { if (!useRemote.getState().linked) useRemote.setState({ linked: true }); };
export const remoteAddress = (url: string | null): void => { if (url !== useRemote.getState().url) useRemote.setState({ url }); };
export const remoteHeard = (on: boolean): void => { if (on !== useRemote.getState().on) useRemote.setState({ on }); };
