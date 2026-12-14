// A procedure's monitor as it stands at the end of one step, for the printed notes (owner, 14 Dec 2026: every procedure step prints the figure and the monitor, readings settled). On paper a measuring
// card draws the whole run, every reading taken; at a step it draws what the clock had reached when the step landed on its stop.
// Pure data: the notes (deck/notes-charts.ts) make it from the procedure's own
// stops, the cards that follow a procedure (talk/ReadingTool.tsx, the procedure graph in talk/ToolCardBody.tsx) read it through the chart environment.
/** The procedure clocks at a step's stop, ms of each kind's own time (the kinds the card's script follows), and whether the procedure's change has been made to the patient by then. */
export interface PrintStep { clocks: Record<string, number>; applied: boolean }
