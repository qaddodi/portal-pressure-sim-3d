// The one answer to "is this surface a bottom sheet or a floating box on this screen?" (menu unification, stage 0: reports/menu-unification.md).
// Before 27 Nov five rules answered it (STACK_MQ, THUMB_MQ / useThumb, usesBottomBar, onPhone, frameIsSheet) and they disagreed on a phone held sideways: the action card
// was a sheet there while History and Treat were side cards. Now every menu, panel and dialog asks this, and only this (lint `one-sheet-rule`).
// The rule: a surface is a sheet exactly when the thumb dock is up (the `phone` and `tablet-tall` screen classes), because that dock is what a sheet rests on. A phone held
// sideways has the laptop's bar and side cards (owner, 27 Nov: "I agree with your suggestions", section 6 question 5).
import { layoutClassOf, isSheetLayout, layoutNow, useLayout } from '../layout/layout-class.ts';

export type SurfaceMode = 'sheet' | 'float';

const modeOf = (l: ReturnType<typeof layoutNow>): SurfaceMode => (isSheetLayout(l) ? 'sheet' : 'float');

/** Pure: the mode for a screen of w x h CSS px, from the one screen class (layout/layout-class.ts). */
export const surfaceModeOf = (w: number, h: number): SurfaceMode => modeOf(layoutClassOf(w, h));

/** The mode now, from the root's `data-layout` (float with no window, as a node test or the first server render). */
export const surfaceModeNow = (): SurfaceMode => modeOf(layoutNow());

/** Whether surfaces are sheets now. */
export const sheetMode = (): boolean => surfaceModeNow() === 'sheet';

/** The mode as a React value: re-renders when the screen turns or the window crosses into another class. */
export const useSurfaceMode = (): SurfaceMode => modeOf(useLayout());
