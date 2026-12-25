// The dart's size as a uniform, apart from chevron-glsl.ts: the route worker reads that file and must not reach three.
import { Vector4 } from 'three';
import { CHEV } from './chevron-glsl.ts';

/** One uniform, so retuning it keeps the compiled programs: x SHARE_MAX, y SHARE, z half MIN_W_PX, w twice LEN_OF_W (all the skin's uniform budget has to spare). */
export const CHEV_UNIFORMS = { uChevHead: { value: new Vector4(CHEV.SHARE_MAX, CHEV.SHARE, 0.5 * CHEV.MIN_W_PX, 2 * CHEV.LEN_OF_W) } };
