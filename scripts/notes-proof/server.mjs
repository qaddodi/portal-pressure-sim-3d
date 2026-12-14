// The proof's one server: a vite dev server of this repo (the app the figures are drawn by, and the modules the notes are laid out with), plus a blank page of the same origin that the
// notes are written into (`/__proof/blank.html`), as the notes page writes them into itself (figures/notes-page.ts -> handout.ts openHandout).
// `figureMs`, when given, is the one change from the app as shipped: the walk's time limit for one figure (in-app.ts FIGURE_MS) is set to it in the served module, never in the file,
// for a machine too busy to draw a figure in the shipped time; the report says so.
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const BLANK = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>notes proof</title></head><body></body></html>';

export async function startServer({ port = 5213, figureMs = 0 } = {}) {
  const { createServer } = await import(resolve(REPO, 'node_modules/vite/dist/node/index.js'));
  const proof = {
    name: 'notes-proof',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/__proof/blank.html') return next();
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.end(BLANK);
      });
    },
    transform(code, id) {
      if (!figureMs || !id.split('?')[0].endsWith('/src/ui/deck/figures/in-app.ts')) return null;
      const out = code.replace(/FIGURE_MS = \d+/, `FIGURE_MS = ${Math.round(figureMs)}`);
      if (out === code) throw new Error('notes-proof: FIGURE_MS not found in in-app.ts');
      return { code: out, map: null };
    },
  };
  const server = await createServer({ root: REPO, logLevel: 'error', plugins: [proof], server: { port, host: '127.0.0.1', strictPort: true, hmr: false } });
  await server.listen();
  return { server, base: `http://127.0.0.1:${port}/`, close: () => server.close() };
}
