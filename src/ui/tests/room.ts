// Where the Tests card stands, for what needs more than its box: the probes' cards and bias (scene/devices/probes), the names' view (scene/labels), .app's dock-side class
// and the shell's probe shift (Shell.tsx probeShift). Set by TestsLayer when the card is up and measured; null when it is closed. Its box also goes to the one room channel
// (surface/room.ts), which is what the figure's room is taken from.
import { create } from 'zustand';
import type { Rect } from '../layout/device.ts';
import type { TestsPlace } from './place.ts';
import { clearFigureRoom, liveFigureRoom, openBoxes } from '../surface/room.ts';
import { useCaseRoom } from '../case/room.ts';

export const useTestsRoom = create<{ place: TestsPlace | null }>(() => ({ place: null }));
/** The store's only writer: TestsLayer says where the card stands, or null when it is closed. */
export const setTestsPlace = (place: TestsPlace | null): void => useTestsRoom.setState({ place });
/** The room the figure is framed in with the panels up (the room itself when none is): the same size as the room, centred in what every open panel and the case's cards leave
 *  (surface/room.ts figureRoom). Root cause of the zoom-out on opening a test (owner, 20 Nov): this was the squeezed room (roomWith), so every camera move an instrument makes (its
 *  shots, its way home, a view change with the card up) fitted the figure into the smaller room and zoomed it out. The size is never squeezed now; only the centre moves. */
export const cutRoom = (room: Rect): Rect => liveFigureRoom(room);
/** The part of the room that every open panel and the case's cards leave, at its own size: where a procedure step's subject is framed (ui/deck/step-camera.ts). The whole figure keeps
 *  cutRoom's rule (the room's size, panned); a step's close shot is a new frame of its own, and fitted into cutRoom's full-size room it ran under the Tests sheet on a phone, which covers
 *  about the lower half of that room (4 Dec: BRTO, BATO and TIPS played from the Watch row). */
export const clearRoom = (room: Rect): Rect => clearFigureRoom(room, openBoxes(), useCaseRoom.getState().cut);
