// The two passes of the full run (review 3 Dec, item 3): every test file that judges a wall-clock budget (tests/serial-lane.json) runs ALONE after the rest, one file at a time, so a shared CPU cannot stall a timed batch;
// every other file runs in parallel first.
/** @param {string[]} all every test file (`tests/x.test.ts`) @param {string[]} lane the serial lane @param {number} cores
 *  @returns {{ name: string, files: string[], concurrency: number }[]} */
export function testPasses(all, lane, cores) {
  const inLane = new Set(lane);
  return [
    { name: 'parallel', files: all.filter((f) => !inLane.has(f)), concurrency: Math.max(2, cores) },
    { name: 'serial lane', files: lane.filter((f) => all.includes(f)), concurrency: 1 },
  ];
}
