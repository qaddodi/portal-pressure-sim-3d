// Where a phone on its side stands the view pill: in the top bar's gap between the patient pill and the Show pill when it fits, else above the dock (owner, 20 Dec).
/** The gap between the patient pill's right edge and the Show pill's left edge, less the 8 px each side. */
export const barRoom = (patientRight: number, showLeft: number): number => showLeft - 8 - (patientRight + 8);
/** The pill stands in the bar only when its whole width fits the gap. */
export const viewsInBar = (room: number, pillWidth: number): boolean => pillWidth > 0 && room >= pillWidth;
