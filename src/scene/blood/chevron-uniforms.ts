// Apart from chevron-glsl.ts, which the route worker reaches: a worker must not bundle three (tests/worker-math.test.ts).
import { Vector4 } from 'three';
import { CHEV } from './chevron-glsl.ts';

/** The head's size as one uniform, so retuning it keeps the compiled programs: x SHARE_MAX, y SHARE, z half MIN_W_PX, w twice LEN_OF_W (all the skin's uniform budget has to spare). */
export const CHEV_UNIFORMS = { uChevHead: { value: new Vector4(CHEV.SHARE_MAX, CHEV.SHARE, 0.5 * CHEV.MIN_W_PX, 2 * CHEV.LEN_OF_W) } };
