// A procedure step's monitor as the notes print it in a panel of its figure group (figures/proc-steps.ts, notes-charts.ts stepCharts): pure, for node.
import { HVPG_TEXT } from '../../tests/ir/copied/monitor.copied.js';
import { SCRIPT_IDS, scriptById } from '../../tests/ir/copied/reading-scripts.copied.js';

/** The width a procedure step's monitor is laid out at, px: it prints in a panel of its figure group, about 50 to 90 mm wide, where a monitor laid out at PRINT_CHART_W printed its words at
 *  4 pt (HVPG Fig. 10, review item 15, 14 Dec). Laid out at 260 px, the card's 12 px words print at 6.5 pt or more in a 50 mm panel, the print floor. */
export const STEP_CHART_W = 260;
/** The words a monitor shows before its tracing starts or while it waits (the catheter's and the readings' notes): a step whose monitor says one has no tracing to print. */
export const MONITOR_WAITS: readonly string[] = [HVPG_TEXT.notes.idle, HVPG_TEXT.notes.wait,
  ...SCRIPT_IDS.flatMap((id) => { const n = (scriptById(id) as { notes?: { idle?: string[]; wait?: string[] } } | null)?.notes; return [n?.idle ?? [], n?.wait ?? []]; })].flat().filter(Boolean);
