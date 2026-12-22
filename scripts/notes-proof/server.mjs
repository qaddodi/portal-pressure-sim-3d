// The proof's one server: a vite dev server of this repo (the app the figures are drawn by, and the modules the notes are laid out with), plus a blank page of the same origin that the
// notes are written into (`/__proof/blank.html`), as the notes page writes them into itself (figures/notes-page.ts -> handout.ts openHandout).
// `figureMs`, when given, is the one change from the app as shipped: the walk's time limit for one figure (in-app.ts FIGURE_MS, and the notes page's watch over its frame, notes-page.ts
// FIGURE_MS, and its wait for the frame's app to start, HELLO_MS) is set in the served modules, never in the files, for a machine too busy to draw in the shipped time; the report says so.
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { readFileSync } from 'node:fs';

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const BLANK = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>notes proof</title></head><body></body></html>';

export async function startServer({ port = 5213, figureMs = 0 } = {}) {
  const { createServer } = await import(resolve(REPO, 'node_modules/vite/dist/node/index.js'));
  const proof = {
    name: 'notes-proof',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        // (the notes ask for their fonts beside the page that holds them: /__proof/fonts/x is the app's own public/fonts/x, so the proof sets the type the app prints, not the machine's stand-ins)
        const font = /^\/__proof\/fonts\/([\w.-]+\.woff2)$/.exec(req.url?.split('?')[0] ?? '');
        if (font) {
          res.setHeader('content-type', 'font/woff2');
          res.end(readFileSync(resolve(REPO, 'public/fonts', font[1])));
          return;
        }
        // (and the PDF's own static fonts, public/fonts/pdf/, which the app's PDF maker reads beside the page: scripts/notes-pdf-proof.mjs)
        const pdfFont = /^\/__proof\/fonts\/pdf\/([\w.-]+\.(?:ttf|json))$/.exec(req.url?.split('?')[0] ?? '');
        if (pdfFont) {
          res.setHeader('content-type', pdfFont[1].endsWith('.json') ? 'application/json' : 'font/ttf');
          res.end(readFileSync(resolve(REPO, 'public/fonts/pdf', pdfFont[1])));
          return;
        }
        if (req.url?.split('?')[0] !== '/__proof/blank.html') return next();
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.end(BLANK);
      });
    },
    transform(code, id) {
      const file = id.split('?')[0];
      // (the walk's limit in the app (in-app.ts), and the notes page's own watch over its frame (notes-page.ts), which lets the frame go after that long without a word from it:
      // a quarter minute longer, so the walk's own limit always speaks first)
      const at = file.endsWith('/src/ui/deck/figures/in-app.ts') ? figureMs : file.endsWith('/src/ui/deck/figures/notes-page.ts') ? figureMs + 15000 : 0;
      if (!figureMs || !at) return null;
      let out = code.replace(/FIGURE_MS = [\d.e+_]+/, `FIGURE_MS = ${Math.round(at)}`);
      // (and the page's wait for the app in its frame to start (HELLO_MS), which a busy machine's cold start also passes)
      if (file.endsWith('notes-page.ts')) out = out.replace(/HELLO_MS = [\d.e+_]+/, `HELLO_MS = ${Math.round(Math.max(90000, at))}`);
      if (out === code) throw new Error(`notes-proof: FIGURE_MS not found in ${file}`);
      return { code: out, map: null };
    },
  };
  // (each port its own prebuilt packages: two runs at once swapped React under each other, and the charts of one printed blank, 22 Dec)
  const server = await createServer({ root: REPO, cacheDir: resolve(REPO, `node_modules/.vite-proof-${port}`), logLevel: 'error', plugins: [proof], server: { port, host: '127.0.0.1', strictPort: true, hmr: false } });
  await server.listen();
  return { server, base: `http://127.0.0.1:${port}/`, close: () => server.close() };
}
