// The tubes as the page draws them: tubes.ts builds the plain mesh (it runs in the workers too), this lays it in a three.js geometry.
import type { BufferGeometry } from 'three';
import { toBufferGeometry } from '../math/to-three.ts';
import { type BuiltTubes as TubeData, type Course, buildTubesSteps as buildTubeData } from './tubes.ts';

export interface BuiltTubes extends Omit<TubeData, 'geometry'> { geometry: BufferGeometry }

/** The tubes built in steps, a strand each (see tubes.ts), ending in the geometry. */
export function* buildTubesSteps(courses: readonly Course[], tubular: readonly number[], radius0: number): Generator<void, BuiltTubes, void> {
  const b = yield* buildTubeData(courses, tubular, radius0);
  return { ...b, geometry: toBufferGeometry(b.geometry) };
}

/** The tubes built to the end, in one go. */
export function buildTubes(courses: readonly Course[], tubular: readonly number[], radius0: number): BuiltTubes {
  const steps = buildTubesSteps(courses, tubular, radius0);
  for (let r = steps.next(); ; r = steps.next()) if (r.done) return r.value;
}
