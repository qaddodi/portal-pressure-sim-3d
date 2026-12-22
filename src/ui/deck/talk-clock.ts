// A talk's clock as words, for the screens that run beside it (the Presenter view and the iPhone remote).

/** How the talk stands against its planned length (deck.minutes shared evenly over the stops after the outline, notes-model.ts minuteAt): "On time",
 *  "1 min behind", "2 min ahead". Under a minute either way is on time. Null when the talk has no length. `i` is the stop on show, `n` the stops (the outline, the slides, the quick check). */
export function paceOf(ms: number, i: number, n: number, minutes: number): string | null {
  if (!(minutes > 0) || n < 3) return null;
  const slides = n - 2, per = (minutes * 60000) / slides;
  const start = Math.max(0, i - 1) * per, end = Math.min(slides, i) * per;
  const off = ms > end ? ms - end : ms < start ? ms - start : 0;
  const m = Math.floor(Math.abs(off) / 60000);
  return m < 1 ? 'On time' : `${m} min ${off > 0 ? 'behind' : 'ahead'}`;
}

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`;
};
