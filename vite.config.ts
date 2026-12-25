import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { glslFiles } from './scripts/gl-scan.mjs';
import { withCsp } from './scripts/csp.mjs';
import { fadeHidden } from './scripts/fade-hidden.mjs';
import { dkInTwins } from './scripts/dk-in-twins.mjs';
import { reduceMirror } from './scripts/reduce-mirror.mjs';
import { viewportUnits } from './scripts/viewport-units.mjs';
import { appCssTags, appCssOrder } from './scripts/app-css.mjs';
import { withCredit } from './scripts/credit.mjs';
import { channelHead } from './scripts/channel.mjs';
import { chartCodeSig } from './scripts/chart-code-sig.mjs';
import { glslComments } from './scripts/glsl-comments.mjs';
import { factFields } from './scripts/fact-fields.mjs';
import { searchIndex } from './scripts/search-index.mjs';
import { libraryAddresses } from './scripts/library-addresses.mjs';

/** The built page's Content-Security-Policy (scripts/csp.mjs). Build only: the dev server's own inline scripts would be refused. */
function csp(): Plugin {
  return { name: 'csp', apply: 'build', transformIndexHtml: { order: 'post', handler: (html) => withCsp(html) } };
}

/** The preview copy says it is not to be indexed; the release names its own address (scripts/channel.mjs). Build only. */
function channel(): Plugin {
  return { name: 'channel', apply: 'build', transformIndexHtml: { order: 'pre', handler: (html) => channelHead(html, process.env.VITE_CHANNEL) } };
}

/** The page's copyright line from its one source (scripts/credit.mjs): in the dev server and the build alike. */
function credit(): Plugin {
  return { name: 'credit', transformIndexHtml: { order: 'pre', handler: (html) => withCredit(html) } };
}

/** The page's entry (src/entry.ts) fetches the app (src/main.tsx) by a dynamic import, so the page's own tags do not name it. This adds them: a modulepreload for the app's chunk and every chunk it statically imports, and
 *  a stylesheet link for the CSS they carry, so the browser (and the offline worker's install list, scripts/pwa.mjs, which reads the page's tags) fetches them at once, beside the entry, instead of after it. */
function appPreload(): Plugin {
  return {
    name: 'app-preload', apply: 'build',
    transformIndexHtml: { order: 'post', handler: (html, ctx) => {
      const bundle = ctx.bundle; if (!bundle) return html;
      const app = Object.values(bundle).find((o) => o.type === 'chunk' && o.facadeModuleId?.replace(/\\/g, '/').endsWith('/src/main.tsx'));
      if (!app || app.type !== 'chunk') throw new Error('app-preload: the app chunk (src/main.tsx) is not in the build');
      // (the order of the stylesheets matters: scripts/app-css.mjs appCssOrder)
      const chunks: Record<string, { imports: string[]; css: string[]; modules: string[] }> = {};
      for (const [name, c] of Object.entries(bundle)) {
        if (c.type === 'chunk') chunks[name] = { imports: c.imports, css: [...(c.viteMetadata?.importedCss ?? [])], modules: Object.keys(c.modules) };
      }
      const { js, css, base } = appCssOrder(chunks, app.fileName);
      if (!base.length) console.warn('app-preload: no chunk holds src/ui/styles/index.css, so the stylesheets keep the walk order (the base sheets may load after the 3D ones)');
      // (the stylesheets are not render-blocking: scripts/app-css.mjs. The cover's own style is inline in index.html, so the first paint does not wait for them; the app waits for them, src/boot/styles.ts)
      const tags = js.map((f) => `<link rel="modulepreload" crossorigin href="./${f}">`).concat(appCssTags([...css])).join('\n    ');
      return html.replace('</head>', `    ${tags}\n  </head>`);
    } },
  };
}

/** `virtual:gl-modules`: a lazy import of every source file that holds GLSL, found by the same scan the GLSL compile test uses, for the ?gl page (src/debug/gl-check-run.ts), so a new shader is checked on the device with nothing to register. */
function glModules(): Plugin {
  const id = 'virtual:gl-modules';
  return {
    name: 'gl-modules',
    resolveId: (s) => (s === id ? '\0' + id : undefined),
    load: (i) => (i === '\0' + id ? `export const GL_MODULES = {\n${glslFiles().map((f: string) => `  ${JSON.stringify(f)}: () => import(${JSON.stringify('/src/' + f)}),`).join('\n')}\n};` : undefined),
  };
}

/** `virtual:search-index`: the words Search ranks every slide by, read from the decks as the build stands (scripts/search-index.mjs). */
function searchWords(): Plugin {
  const id = 'virtual:search-index';
  return {
    name: 'search-index',
    resolveId: (s) => (s === id ? '\0' + id : undefined),
    load: async (i) => (i === '\0' + id ? `export default ${JSON.stringify(await searchIndex())};` : undefined),
  };
}

/** Which library chunk a module goes in (undefined: the bundler decides, as for all of the app's own code). */
export function vendorChunk(id: string): string | undefined {
  const m = /node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(id.split('\\').join('/'));
  if (!m) return undefined;
  if (m[1] === 'three') return 'three';
  // react-dom/server draws only the printed notes' charts: it goes with that lazy chunk, not the first load
  if (m[1] === 'react-dom' && /\/react-dom\/(?:server[.?]|cjs\/react-dom-server)/.test(id.split('\\').join('/'))) return undefined;
  if (m[1] === 'react' || m[1] === 'react-dom' || m[1] === 'scheduler') return 'react';
  return undefined;
}

// `base: './'` so the built site works at any address: the repo's Pages URL, a preview folder, or a local server.
export default defineConfig({
  base: './',
  // (the signature of the code the baked chart numbers are made by: ui/charts/baked/key.ts, scripts/chart-code-sig.mjs)
  define: { __CHART_CODE_SIG__: JSON.stringify(chartCodeSig()) },
  plugins: [libraryAddresses(), glslComments(), factFields(), react(), credit(), channel(), glModules(), searchWords(), appPreload(), csp()],
  // the 2D stylesheets' `:not([hidden])` also means "not faded off" here (scripts/fade-hidden.mjs; Plan 42)
  // (dkInTwins: the .dk-in twin of every 2D rule that names the card's direct child; on since Mohammad's review of the captures, 27 Nov: scripts/dk-in-twins.mjs)
  // (viewportUnits: every vh, vw and vmin is built as the registered px length --u-*, so a card laid out under CSS zoom is the resting card, scripts/viewport-units.mjs)
  // (reduceMirror, last so the twins are mirrored too: under Reduce Motion each rule's transition keeps its own fades and drops its motion, scripts/reduce-mirror.mjs)
  css: { postcss: { plugins: [viewportUnits(), fadeHidden(), dkInTwins(), reduceMirror()] } },
  worker: { format: 'es', plugins: () => [factFields()] },
  build: {
    // (hidden source maps, 13 Dec 2026: a map is written beside each chunk and the chunk does not name it, so no browser fetches it; a tester's stack trace is read against it. The offline worker does not hold it: scripts/pwa.mjs listFiles. hash-data.mjs moves its columns when it rewrites a data file's name)
    target: 'es2022', sourcemap: 'hidden', chunkSizeWarningLimit: 700,
    // The libraries are chunks of their own: their file names (content hashes) stay the same from one deploy to the next, so a returning visitor's browser and
    // the offline worker fetch only the app's own code again, and the boot entry is the app, not three.js with the app inside it.
    rollupOptions: { output: { manualChunks: vendorChunk } },
  },
  server: { host: true },
});
