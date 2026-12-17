// The strand lines' material flags (the one use of three in strands.ts, kept apart so the plate worker's graph carries none).
import { CustomBlending, DoubleSide, OneFactor, OneMinusSrcAlphaFactor } from 'three';

/** The lines' material flags, worn by the real material (strand-lines.ts lineMaterial) and its boot stand-in alike, so both have one program.
 *  (as the marks plate: depth-tested, writing none, the vessels draw over it; premultiplied) */
export const STRAND_LINES_FLAGS = {
  transparent: true, depthWrite: false, depthTest: true, side: DoubleSide,
  blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
} as const;
