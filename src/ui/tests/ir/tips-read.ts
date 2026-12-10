// What the TIPS view (TipsView.tsx) re-renders on from the model's frame. Kept out of the component so a node test runs the very selector.

/** The PPG in tenths and whether either stent has no flow (`still`): a clot that stops the stent changes the key even when the PPG barely moves. */
export function tipsReadKey(metrics: unknown): string {
  const m = metrics as { ppg?: number; tips?: { still?: boolean }; dips?: { still?: boolean } } | undefined;
  return `${Math.round((m?.ppg ?? 0) * 10)}|${m?.tips?.still ? 1 : 0}${m?.dips?.still ? 1 : 0}`;
}
