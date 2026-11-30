// OKLab (Ottosson) in GLSL, so a lightness offset keeps the hue: the Trichrome lens's collagen in the plate shader (the cell shader, hepatocytes.ts, keeps its own copy of the same maths).
export const OKLAB_GLSL = /* glsl */ `
vec3 okFrom(vec3 c) {
  vec3 l = pow(max(c, 0.0), vec3(2.2));
  vec3 lms = vec3(0.4122214708 * l.r + 0.5363325363 * l.g + 0.0514459929 * l.b, 0.2119034982 * l.r + 0.6806995451 * l.g + 0.1073969566 * l.b,
    0.0883024619 * l.r + 0.2817188376 * l.g + 0.6299787005 * l.b);
  lms = pow(max(lms, 0.0), vec3(1.0 / 3.0));
  return vec3(0.2104542553 * lms.x + 0.7936177850 * lms.y - 0.0040720468 * lms.z, 1.9779984951 * lms.x - 2.4285922050 * lms.y + 0.4505937099 * lms.z,
    0.0259040371 * lms.x + 0.7827717662 * lms.y - 0.8086757660 * lms.z);
}
vec3 okTo(vec3 o) {
  vec3 lms = vec3(o.x + 0.3963377774 * o.y + 0.2158037573 * o.z, o.x - 0.1055613458 * o.y - 0.0638541728 * o.z, o.x - 0.0894841775 * o.y - 1.2914855480 * o.z);
  lms = lms * lms * lms;
  vec3 l = vec3(4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z, -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
    -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z);
  return clamp(pow(max(l, 0.0), vec3(1.0 / 2.2)), 0.0, 1.0);
}
vec3 liftL(vec3 c, float dL) { vec3 o = okFrom(c); o.x += dL; return okTo(o); }
`;
