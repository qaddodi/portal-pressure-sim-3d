// The words History says, from the original (src/ui/timeline.js markerRows, historyRows); tests/compare-words.test.ts finds each in the original source when PPS_2D_REPO points at a checkout.
export const HIST = {
  title: 'History', start: 'Start', goBack: 'Go back here', backHere: 'Back to this moment', compare: 'Compare with now',
  nothing: 'Nothing has happened yet.', nothingHint: ' Change something on the figure, or jump ahead in time.',
  nogo: 'Can’t go back here: the model didn’t save this moment.',
  patient: (label: string) => `Patient: ${label}`,
} as const;
