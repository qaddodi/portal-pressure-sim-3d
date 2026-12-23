// @ts-check
// A headless page of the app for the scripts that walk it (layout-check.mjs, tap-hunt.mjs): a dev server of this checkout, or a published copy at `url`, and a browser with no WebGL.
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PREVIEW = 'https://qaddodi.github.io/portal-pressure-sim-3d/preview';

/** The browser module, or null with the reason printed. @param {string} who */
export function browserModule(who) {
  try { return createRequire(import.meta.url)('playwright').chromium; } catch { /* below */ }
  console.error(`${who}: playwright is not installed here (the cloud container has it; on a Mac: npm i -g playwright)`);
  return null;
}
/** The address to walk, and how to let it go. No file watching: an edit made while a run walks would reload the page and lose the run. @param {string | null} url */
export async function servePage(url) {
  if (url) return { base: url, close: async () => {} };
  const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href);
  const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, host: '127.0.0.1', watch: null, hmr: false } });
  await server.listen();
  return { base: `http://127.0.0.1:${server.httpServer.address().port}`, close: () => server.close() };
}
export const NO_GPU = ['--disable-gpu', '--disable-webgl', '--disable-webgl2'];

/** Runs in the page before the app: a chart hands over one empty pixel in place of its picture, which these walks never look at (half of a walk's work, 22 Dec). Its box and its words are untouched. */
export function noChartPixels() {
  if (typeof OffscreenCanvas === 'undefined') return;
  const real = OffscreenCanvas.prototype.transferToImageBitmap;
  OffscreenCanvas.prototype.transferToImageBitmap = function () { const one = new OffscreenCanvas(1, 1); one.getContext('2d'); return real.call(one); };
}
