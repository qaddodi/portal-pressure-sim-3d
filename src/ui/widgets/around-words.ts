// The words of Around the last procedure's foot line. Pure, so node reads it.
/** What the foot says before any procedure has been played on this patient. */
export const AROUND_NONE = 'No procedure played on this patient yet.';
/** What it says after one: the procedure, and that the graph is the readings around it. */
export const aroundWords = (kind: string): string => `${kind.toUpperCase()} just played: the readings around it.`;
