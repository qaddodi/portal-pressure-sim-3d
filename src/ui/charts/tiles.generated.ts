// A reading's name, unit and direction: the one table of the slides, Tests and the charts (src/ui/deck/from2d/table-marks.js). Kept as this file's name so the chart code's imports stand; since 3 Dec 2026 it holds no table of its own.
export interface TileInfo { t: string; long?: string; bp?: boolean; mean?: string; meanN?: string; n?: string; s?: string; u: string; /** multiplier from the engine's value to the printed one */ x?: number; /** decimals printed (1 when absent) */ d?: number; /** -1: lower is better, 1: higher is better */ better?: number }
import { TILE as ONE_TABLE, NO_ASC as NO_ASC_ONE } from '../deck/from2d/table-marks.js';
export const TILE: Record<string, TileInfo> = ONE_TABLE as Record<string, TileInfo>;
/** the ascites volume (mL) under which a patient has no fluid to drain */
export const NO_ASC: number = NO_ASC_ONE;
