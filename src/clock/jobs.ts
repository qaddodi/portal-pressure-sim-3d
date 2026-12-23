// Every job of the background slot, by tag (spike plan, 10 Dec, section F, guard G2). A job's tag is typed as one of these (clock/idle.ts QuietOpts.tag), so a new job does not typecheck
// until it is written here, and tests/background-step-cap.test.ts runs every job it can in node to its end and holds each step to the step cap (clock/budget.ts STEP_CAP_MS, halved in node).
// A job that cannot run in node (it needs the chip, a service worker or the page) says why here instead: the walk then knows it was left out on purpose, never by oversight.

export interface JobEntry {
  /** where the job is made and what it does, in a few words */
  what: string;
  /** null: the node walk runs it to its end; otherwise why it cannot run in node */
  notInNode: string | null;
}

export const JOBS = {
  ladder: { what: 'the warm-up ladder after the first picture (boot/warm.ts)', notInNode: 'each rung is a page module: instruments, fonts, the chart surface' },
  'split-twin': { what: 'the split orbit\'s second figure, built a step at a time (scene/twin/split.ts)', notInNode: null },
  'solver-warm': { what: 'the label solver\'s first solve, ahead of the first label (scene/labels/LabelLayer.tsx)', notInNode: null },
  'liver-shape': { what: 'a scarred liver\'s shape and its bake (scene/organs/layer.ts)', notInNode: null },
  'liver-prebake': { what: 'the liver\'s bake ahead of the first scarred patient (scene/organs/layer.ts)', notInNode: null },
  'circuit-skins': {
    what: 'the Circuit\'s baked skins fetched after the first picture (scene/parts/skins.ts)',
    notInNode: 'under node the baked file is read from disk with the scene, so the job is never made',
  },
  'circuit-skins-build': { what: 'the Circuit\'s skins laid in a step at a time once the file is in (scene/parts/skins.ts)', notInNode: 'made by circuit-skins, which node never needs' },
  micro: { what: 'the Lobule and Sinusoid, built a step at a time (scene/parts/micro.ts)', notInNode: null },
  'warm-rest': { what: 'the shaders the first picture does not draw (scene/materials/warm-split.ts)', notInNode: 'needs the chip: it links shaders' },
  'prime-programs': { what: 'each program\'s first-use reads, ahead of its first draw (scene/Stage.tsx)', notInNode: 'needs the chip: it reads programs back from a live context' },
  prepare: { what: 'the lazy caches made ahead: catheters, organ masks, the tamponade line, Doppler warm-up (scene/prepare.ts)', notInNode: null },
  'warm-organ-map': { what: 'the organ map\'s two target kinds, every organ drawn once off screen (scene/Stage.tsx)', notInNode: 'needs the chip: it draws' },
  'warm-pipelines': { what: 'each pass\'s pipeline states, drawn once off screen (scene/Stage.tsx)', notInNode: 'needs the chip: it draws' },
  upload: { what: 'geometry buffers sent to the chip (scene/Stage.tsx)', notInNode: 'needs the chip: it uploads' },
  'upload-textures': { what: 'pictures sent to the chip (scene/Stage.tsx)', notInNode: 'needs the chip: it uploads' },
  'sw-register': { what: 'the offline worker\'s registration (pwa/register.ts)', notInNode: 'needs a service worker' },
  'sw-fill': { what: 'the offline worker\'s cache fill (pwa/register.ts)', notInNode: 'needs a service worker' },
  calibrate: { what: '?perf\'s calibration kernel (clock/calibrate.ts)', notInNode: null },
} as const satisfies Record<string, JobEntry>;

export type JobTag = keyof typeof JOBS;
