// The text ?perf and Settings > Diagnostics > Show frame breakdown both show and Copy: one source, so the two never differ.
// (The breakdown was missing the figure line, the draw calls and the scene's movers.)
import { clock } from '../../clock/frame.ts';
import { perfReport } from './report.ts';
import { useSettings } from '../../state/settings.ts';
import { resolveLook } from '../../looks/looks.ts';
import { renderStats } from '../../clock/render-stats.ts';
import { cel } from '../../scene/api.ts';
import { spans } from '../../boot/spans.ts';
import { bootDigest } from '../../boot/digest.ts';
import { shaderFailureLine } from '../../debug/shader-fail.ts';

// what the figure is drawn with now: the canvas's pixel ratio against the screen's, and what takes the edges (post-aa.ts describe)
const figureLine = (): string => {
  const d = cel.post.describe(), w = innerWidth || 1;
  if (!d.width) return `figure: no pass target yet · edges: ${d.aa}`;
  return `figure: ${d.width}×${d.height} canvas = ${(d.width / w).toFixed(2)}x on a ${devicePixelRatio}x screen · edges: ${d.aa}`;
};
export const perfText = (): string => perfReport(clock.stats(), {
  ua: navigator.userAgent,
  dpr: devicePixelRatio,
  size: `${innerWidth}×${innerHeight}`,
  look: resolveLook(useSettings.getState().look, matchMedia('(prefers-color-scheme: dark)').matches),
  hash: (import.meta.env.VITE_BUILD as string | undefined) ?? 'dev',
  shaders: shaderFailureLine(),
  gl: renderStats(),
  skin: cel.skinStats,
  scene: { moving: cel.movingSystems, ambientOnly: cel.ambientOnly },
  figure: figureLine(),
  organMap: cel.organMapStats,
  spans: spans(),
  boot: bootDigest(),
});
