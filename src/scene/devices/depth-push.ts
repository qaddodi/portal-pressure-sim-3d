// The vertex code of a depth-tested device part (the stent): the clip depth of the point `viewPos` moved `depthPush` toward the camera (view space looks down -z), the screen position kept.
export const DEPTH_PUSH_GLSL = (viewPos: string): string =>
  `  { vec4 dz = projectionMatrix * vec4(${viewPos} + vec3(0.0, 0.0, depthPush), 1.0); gl_Position.z = dz.z / dz.w * gl_Position.w; }`;
