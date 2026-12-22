// What the talk's own screen knows of the iPhone remote: the address the join card's code carries (null until the meeting point answers) and whether a phone is running the talk.
import { create } from 'zustand';

export const useRemote = create<{ url: string | null; on: boolean }>(() => ({ url: null, on: false }));
export const remoteAddress = (url: string | null): void => { if (url !== useRemote.getState().url) useRemote.setState({ url }); };
export const remoteHeard = (on: boolean): void => { if (on !== useRemote.getState().on) useRemote.setState({ on }); };
