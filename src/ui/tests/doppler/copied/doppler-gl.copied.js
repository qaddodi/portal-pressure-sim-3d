// Copied from the 2D app at b3058ef3 (doppler-gl.js, the display pass FS). Kept here since 28 Nov 2026: edit this file directly.
// The trace's picture: the spectrum ring, the noise floor over it and the wall filter's dark band (2D draws it in the chart drawer's context, one fragment a pixel).
// The 3D app draws the lines in the same pass (spectrum-gl.ts splices doppler-synth's shader into this one: no ring), so a line's pixels are the 2D ones.
export const DISPLAY_FS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D ring;
uniform ivec2 size;      // the trace's width and height (device px; the ring's too)
uniform ivec2 org;       // the trace's bottom-left corner in the canvas (device px, from the bottom)
uniform int p;           // the ring column of the newest line: the screen's left edge shows column p + 1
uniform ivec2 nOff;      // where the noise floor is read from (its view, moved a few times a second)
uniform float nBin;      // the noise's frequency bin, px
uniform int nRun;        // how many columns share one noise line
uniform float noiseA;    // the noise's share (1 on the grey spectrum, 0.3 under the colour modes)
uniform vec2 wall;       // the wall filter's band: the baseline's row from the top, its half height (px)
out vec4 o;
// The noise floor, worked out here where it was a texture built on the CPU (a log and a pow for each of 2 M pixels, at every size change):
// exponential power, one draw for each noise line (a few columns) and frequency bin, smooth over the bins, log-compressed.
uint nh(uint a, uint b) {
  uint h = a * 747796405u + b * 2891336453u + 1013904223u;
  h ^= h >> 15; h *= 2246822519u; h ^= h >> 13; h *= 3266489917u; h ^= h >> 16;
  return h;
}
float nexpo(uint g, uint b) { return -log(1.0 - float(nh(g, b) >> 8) * (1.0 / 16777216.0) * 0.999999); }
vec3 floorAt(ivec2 t) {
  uint g = uint(t.x / nRun);
  float fb = float(t.y) / nBin, f0 = fract(fb), f = f0 * f0 * (3.0 - 2.0 * f0);
  uint b0 = uint(floor(fb));
  float N = nexpo(g, b0) + (nexpo(g, b0 + 1u) - nexpo(g, b0)) * f;
  float I = (log(N) * 4.342944819032518 - 2.5) / 30.0;
  I = I <= 0.0 ? 0.0 : pow(min(1.0, I), 1.2);
  return vec3(236.0, 240.0, 250.0) / 255.0 * I;
}
void main() {
  int lx = int(gl_FragCoord.x) - org.x, ly = size.y - 1 - (int(gl_FragCoord.y) - org.y);
  int c = lx + p + 1;
  if (c >= size.x) c -= size.x;
  vec3 r = texelFetch(ring, ivec2(c, ly), 0).rgb;
  vec3 n = floorAt(nOff + ivec2(lx, ly));
  vec3 col = min(vec3(1.0), r + n * noiseA);
  float a = wall.y > 0.0 ? 0.9 * max(0.0, 1.0 - abs(float(ly) + 0.5 - wall.x) / wall.y) : 0.0;
  o = vec4(col * (1.0 - a), 1.0);
}`;
