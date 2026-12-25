import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { KERNEL_NODE_MS, kernel } from '../src/clock/calibrate.ts';

/**
 * How crowded the machine was while a node walk ran. Beside other tests (a pre-push, a second thread's run) on a shared CPU the scheduler hands the walk a share of a core,
 * and every part of a frame takes longer on the wall by that share while the code does no more. Each sample runs the calibration kernel (clock/calibrate.ts) until it has
 * used PROBE_CPU_MS of this process's CPU and keeps the wall time it took over that CPU time: 1 alone, about 1.5 when six runners share four cores. The walk's test holds
 * each ceiling at the walk's load (tests/frame-cost-walk.test.ts, tests/background-step-cap.test.ts), so a run judges the code, not the neighbours.
 *
 * Not one kernel run timed: its 0.9 ms fits inside a time slice, so it reads the same on an idle and a crowded CPU (11 Dec: 1.11 while the walk's frames ran twice as long).
 * Not the walk's own wall over CPU time: the step walk waits between turns, and a wait is not load.
 */
export interface WalkLoad {
  /** take one sample: call between frames, every so often */
  sample(): void;
  /** what the walk hands its test */
  record(): LoadRecord;
}
export interface LoadRecord {
  /** each sample's wall over CPU time (1 or more) */
  probe: number[];
  /** each sample's fastest kernel run on the wall (ms): the machine's own speed then, whoever else is busy (one run fits inside a time slice) */
  kernel?: number[];
  /**
   * How much of the cores this walk did not use the rest of the machine kept busy over the whole walk (0 to 1; null where /proc/stat cannot be read). The probe cannot see all of a
   * neighbour's cost: beside three busy cores a frame that allocates (a first open) ran 2 to 3 times as long in every walk while the probe read 1.0 (11 Dec), as the collector's
   * helper threads lose the idle cores they had. A wall-clock judgment on a busy machine says so instead of naming a part.
   */
  neighbours: number | null;
}

/** CPU time a sample spends: several time slices, so a crowded CPU's preemption shows. */
const PROBE_CPU_MS = 15;

/** The machine's busy and total jiffies (all cores), or null off Linux. */
function procStat(): { busy: number; total: number } | null {
  try {
    const f = readFileSync('/proc/stat', 'utf8').split('\n')[0]!.trim().split(/\s+/).slice(1).map(Number);
    // (user nice system idle iowait irq softirq steal: idle and iowait are not busy)
    const total = f.slice(0, 8).reduce((a, v) => a + v, 0);
    return { busy: total - f[3]! - f[4]!, total };
  } catch { return null; }
}

export function walkLoad(): WalkLoad {
  const probe: number[] = [], ran: number[] = [], stat0 = procStat(), cpu0 = process.cpuUsage();
  return {
    sample() {
      const w0 = performance.now(), c0 = process.cpuUsage();
      let used = 0, fast = Infinity;
      while (used < PROBE_CPU_MS) {
        const k0 = performance.now();
        kernel();
        fast = Math.min(fast, performance.now() - k0);
        const c = process.cpuUsage(c0);
        used = (c.user + c.system) / 1000;
      }
      probe.push(Math.max(1, (performance.now() - w0) / used)); ran.push(fast);
    },
    record() {
      const stat1 = procStat(), c = process.cpuUsage(cpu0);
      if (!stat0 || !stat1 || stat1.total <= stat0.total) return { probe, kernel: ran, neighbours: null };
      // (jiffies are 10 ms; this process's own CPU time is taken out of the busy and the total both)
      const own = (c.user + c.system) / 10_000, busy = stat1.busy - stat0.busy - own, free = stat1.total - stat0.total - own;
      return { probe, kernel: ran, neighbours: free > 0 ? Math.min(1, Math.max(0, busy / free)) : null };
    },
  };
}

/** Above this share of the free cores kept busy by others, a walk's wall-clock judgment is not made alone, and the test says so (tests/serial-lane.json runs it alone). */
export const BUSY_MACHINE = 0.25;
/** What a failing walk adds when its machine was busy. */
export const busyWords = (r: LoadRecord): string => r.neighbours !== null && r.neighbours > BUSY_MACHINE
  ? ` (judged on a busy machine: other programs kept ${Math.round(r.neighbours * 100)}% of the free cores busy while it walked; this test judges wall time and runs alone, after the rest, in the pre-push and the nightly; run it alone to judge the code)`
  : '';

/**
 * The load a ceiling is held at: the 90th percentile sample, as a crowded CPU's slow stretches come and go and a frame can land in the worst of them; never under 1.
 */
export function loadFactor(r: LoadRecord): number {
  if (!r.probe.length) return 1;
  const s = [...r.probe].sort((a, b) => a - b);
  return Math.max(1, s[Math.min(s.length - 1, Math.floor(s.length * 0.9))]!);
}

/** The machine's speed a ceiling is held at (owner, 22 Dec, docs/decisions.md): the walk's median kernel run over the kernel's time where the ceilings were measured
 *  (clock/calibrate.ts), never under 1: one container read 0.88 ms on 10 Dec, then 1.95 and 1.2 on 22 Dec with the same code. */
export function speedFactor(r: LoadRecord): number {
  const s = [...(r.kernel ?? [])].sort((a, b) => a - b);
  return s.length ? Math.max(1, s[s.length >> 1]! / KERNEL_NODE_MS) : 1;
}

/**
 * The skins, welds and organs baked as the pre-push bakes them, before a walk builds its scene: without the files the scene meshes them live and a walk judges that instead
 * (11 Dec: "split-twin: twin skins" 19 s in a container where the skins were not baked). Each bake skips itself when nothing it is made from changed, so this is about 0 s.
 */
export async function bakedFirst(): Promise<void> {
  const run = promisify(execFile), root = fileURLToPath(new URL('..', import.meta.url));
  await Promise.all(['bake-skins', 'bake-welds', 'bake-organs'].map((b) => run(process.execPath, [`scripts/${b}.mjs`], { cwd: root, maxBuffer: 1 << 26, timeout: 600_000 })));
}
