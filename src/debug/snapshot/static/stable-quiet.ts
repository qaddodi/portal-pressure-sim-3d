// A missing reading means the solve failed, was cancelled, or this request is ineligible.
export function canSkipHold(before: string | undefined, awake: boolean, fonts: string | undefined,
  stale: () => number, read: () => string): boolean {
  return !!before && !awake && fonts === 'loaded' && stale() === 0 && before === read();
}
