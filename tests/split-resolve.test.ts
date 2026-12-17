// The split orbit's resolves (speed, 13 Dec): the real three WebGLRenderer on a fake GL that records every blitFramebuffer and whether the scissor test was on, driven through the same helpers
// parts/render.ts uses (drawUnresolved, confine, resolveNow). Before: each of the four passes resolved under its own half's scissor. Now: none, then one over the whole target.
// (Which pixels a blit covers under a scissor is the GPU's: this proves the number and the state of the blits, not the picture.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WebGLRenderer, WebGLRenderTarget, Scene, PerspectiveCamera } from 'three';
import { drawUnresolved, resolveNow } from '../src/scene/post-aa.ts';
import { confine } from '../src/scene/twin/region.ts';
import { renderPart } from '../src/scene/parts/render.ts';

function fakeGl(log: string[]): WebGL2RenderingContext {
  const consts = new Map<string, number>(); let next = 1, scissor = false;
  const c = (k: string): number => { if (!consts.has(k)) consts.set(k, next++); return consts.get(k)!; };
  const canvas = { addEventListener() {}, removeEventListener() {}, style: {}, width: 100, height: 100 };
  return new Proxy({} as Record<string, unknown>, {
    get(_t, k: string) {
      if (/^[A-Z0-9_]+$/.test(k)) return c(k);
      if (k === 'canvas') return canvas;
      if (k === 'drawingBufferWidth' || k === 'drawingBufferHeight') return 100;
      return (...a: unknown[]) => {
        if (k === 'blitFramebuffer') log.push(scissor ? 'blit under scissor' : 'blit whole');
        if (k === 'enable' && a[0] === c('SCISSOR_TEST')) scissor = true;
        if (k === 'disable' && a[0] === c('SCISSOR_TEST')) scissor = false;
        if (k === 'getParameter') return a[0] === c('VERSION') ? 'WebGL 2.0' : a[0] === c('SHADING_LANGUAGE_VERSION') ? 'WebGL GLSL ES 3.00' : a[0] === c('VENDOR') || a[0] === c('RENDERER') ? 'fake' : 16;
        if (k === 'getContextAttributes') return { alpha: true, depth: true, stencil: true, antialias: false, premultipliedAlpha: true };
        if (k === 'getShaderPrecisionFormat') return { rangeMin: 127, rangeMax: 127, precision: 23 };
        if (k === 'checkFramebufferStatus') return c('FRAMEBUFFER_COMPLETE');
        if (k === 'getSupportedExtensions') return [];
        if (k === 'getExtension' || k === 'getError') return k === 'getError' ? 0 : null;
        return /^create/.test(k) ? {} : undefined;
      };
    },
  }) as unknown as WebGL2RenderingContext;
}

test('the split orbit: the twin\'s two passes and the page\'s two make no resolve, and one resolve over the whole target follows the lifted scissor', () => {
  const log: string[] = [];
  const gl = fakeGl(log);
  const renderer = new WebGLRenderer({ canvas: (gl as unknown as { canvas: HTMLCanvasElement }).canvas, context: gl });
  renderer.info.autoReset = false;
  const into = new WebGLRenderTarget(100, 100, { samples: 4, depthBuffer: true, stencilBuffer: true });
  const cam = new PerspectiveCamera(), scene = new Scene();
  const pass = () => drawUnresolved(into, () => renderer.render(scene, cam));
  renderer.setRenderTarget(into);
  confine(into, { x: 0, y: 0, w: 40, h: 100 }); renderer.setRenderTarget(into);   // the twin's half
  pass(); pass();
  confine(into, { x: 40, y: 0, w: 60, h: 100 }); renderer.setRenderTarget(into);   // the page's
  pass(); pass();
  assert.deepEqual(log, [], 'four passes, no resolve');
  confine(into, null); renderer.setRenderTarget(into);
  resolveNow(renderer, into, cam);
  assert.deepEqual(log, ['blit whole'], 'one resolve, the scissor off');
  assert.equal(into.samples, 4, 'the target keeps its samples');
  // and what it replaces: a pass drawn as is resolves under its half's scissor
  log.length = 0;
  confine(into, { x: 0, y: 0, w: 40, h: 100 }); renderer.setRenderTarget(into);
  renderer.render(scene, cam);
  assert.deepEqual(log, ['blit under scissor'], 'each pass used to blit its own half');
  into.dispose(); renderer.dispose();
});

test('the real drawShared (the twin\'s two passes) makes no resolve of its own, and leaves the target bound with its samples and its scissor off', () => {
  const log: string[] = [];
  const gl = fakeGl(log);
  const renderer = new WebGLRenderer({ canvas: (gl as unknown as { canvas: HTMLCanvasElement }).canvas, context: gl });
  renderer.info.autoReset = false;
  const into = new WebGLRenderTarget(100, 100, { samples: 4, depthBuffer: true, stencilBuffer: true });
  const cam = new PerspectiveCamera(), scene = new Scene();
  const uniform = { value: 0 };
  // (the parts of a scene drawShared touches; the rest of a scene is not in this path)
  const self = {
    rig: { placed: true, camera: cam }, scene, shared: { dpr: uniform, res: { value: { y: 100 } }, bounds: { update() {} } }, blood: { shared: { dpr: uniform } },
    disease: { organs: { setDpr() {}, setDetail() {} } }, circuit: { t: 0 }, clearColor: () => 0x000000,
  };
  renderer.setRenderTarget(into);
  renderPart.drawShared.call(self as never, renderer, into, { x: 0, y: 0, w: 40, h: 100 }, 1);
  assert.deepEqual(log, [], 'neither of the twin\'s passes resolves');
  assert.equal(into.samples, 4);
  assert.equal(into.scissorTest, false);
  // the page\'s scene then draws its own passes and the one resolve covers both halves
  confine(into, { x: 40, y: 0, w: 60, h: 100 }); renderer.setRenderTarget(into);
  drawUnresolved(into, () => renderer.render(scene, cam)); drawUnresolved(into, () => renderer.render(scene, cam));
  confine(into, null); renderer.setRenderTarget(into); resolveNow(renderer, into, cam);
  assert.deepEqual(log, ['blit whole']);
  into.dispose(); renderer.dispose();
});
