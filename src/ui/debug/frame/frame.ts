// The device sizes (the 2D app's gallery/device-frame.js, whose `?debug=frame` page was retired 3 Dec 2026): the frames the audit, the promo and the stress runs hold the app in, at a phone's or iPad's size,
// so the app inside sees a 390 px wide screen and its media queries lay a card out as a phone does. One frame at a time, because WebKit keeps about 16 WebGL contexts per
// page and each app instance uses several (tests/webgl-budget.test.ts).
//   fitScale(390, 844, 1200, 800) -> 0.9 (drawn at 0.9 so the whole phone shows; the app inside still sees 390 x 844)
import { GALLERY_DEVICES } from '../devices.ts';

export interface FrameDevice { label: string; w: number; h: number; turn: string | null; phone: boolean }
export const FRAME_DEVICES: Readonly<Record<string, FrameDevice>> = Object.freeze(Object.fromEntries(GALLERY_DEVICES.map((d) => [d.id, { label: d.label, w: d.w, h: d.h, turn: d.turn, phone: d.phone }])));

/** The scale that fits a w x h frame in the room (never above 1: a frame is not blown up). */
export const fitScale = (w: number, h: number, roomW: number, roomH: number): number => Math.max(0.1, Math.min(1, roomW / w, roomH / h));
