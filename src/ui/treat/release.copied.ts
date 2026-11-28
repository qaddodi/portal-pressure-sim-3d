// Copied from the 2D app at b3058ef3 (ease.js releaseSpeed, SHEET_*, isFlick). Kept here since 28 Nov 2026: edit this file directly.
// @ts-nocheck
export function releaseSpeed(trail: [number, number][], now: number): number {
  if (!trail?.length) return 0;
  const last = trail[trail.length - 1];
  if (now - last[0] > 80) return 0;
  let i = trail.length - 1;
  while (i > 0 && last[0] - trail[i - 1][0] <= 100) i--;
  const dt = last[0] - trail[i][0];
  return dt > 0 ? (last[1] - trail[i][1]) / dt : 0;
}
export const SHEET_FLICK_MIN = 0.9, SHEET_FLICK_FAR = 40, SHEET_CLOSE_PX = 90, SHEET_CLOSE_SHARE = 0.3;
export function isFlick(dy: number, speed: number, avg: number, min: number, far: number): boolean {
  if (!(dy > far)) return false;
  return speed > min || (avg > min && speed >= 0);
}
