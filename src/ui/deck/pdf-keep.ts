// Print notes' PDF gets an address that lasts as long as the tab that shows it (15 Dec 2026, Mohammad: "when I try to download it or print it it doesn't really work", on more than one
// browser). Root cause: the notes tab made the PDF, wrapped it in a blob: address and went to that address in the same tab (notes-pdf.ts). A blob: address belongs to the page that made it
// and dies when that page is gone, which is the moment the tab goes to the PDF: the browser's viewer drew the bytes it had already read, but anything that reads the address again (Download,
// Save As, Share, Print in some viewers, reload) found nothing (WebKit bug 226509: "The blob is gone once the page navigates away"), and a file that was saved got a random name.
// The fix: the PDF is kept in this copy's own cache storage under a real address of the site (<scope>notes-pdf/<talk>/<name>-lecture-notes.pdf) and the service worker answers that address
// from it (scripts/pwa.mjs), with the PDF's type and its file name. The tab goes there instead: every later read of the address is answered, by any viewer, for as long as the PDF is kept.
// The address is checked through the worker before the tab goes to it; a page with no worker in charge (a local run, a first visit before the worker took over, a worker from an older build
// without the route) gets the blob as before.
import { fileSlug } from '../text/slug.ts';

/** The folder of kept PDFs under the site's scope; the service worker answers every address in it (scripts/pwa.mjs imports this). */
export const PDF_DIR = 'notes-pdf/';
/** The cache the PDFs are kept in, one per copy of the site (the live site and /preview/ each keep their own): this prefix and the scope's path. Not the build's cache (`pps3d@`), so an update or
 *  the build pill never drops a PDF a tab is showing. */
export const PDF_CACHE_PREFIX = 'pps3d-notes@';
/** How many PDFs a copy keeps (the newest; older ones go when one is added). A tab still showing an older one keeps its picture, and its address answers until then. */
export const PDF_KEEP = 4;
/** The header the worker adds to a kept PDF's answer, so the page can tell its own kept file from anything else the address could return (a host's 404 page, a dev server's index page). */
export const PDF_KEPT_HEADER = 'x-pps-kept';

/** The header a kept PDF carries for what it was made of (figures/keep.ts keepKey: the build, the talk, a talk of your own's words): Print notes opens it again only when that is still so. */
export const PDF_MADE_HEADER = 'x-pps-made';
const madeOf = (made: string): string => encodeURIComponent(made);

/** The file's name: the talk's title as a file name, then "lecture-notes.pdf". Pure. */
export const pdfName = (title: string): string => `${fileSlug(title, 60, 'notes')}-lecture-notes.pdf`;
/** A kept PDF's address under `scope` (the app's own folder, ending in a slash). Pure. */
export const pdfAddress = (scope: string, talk: string, title: string): string => new URL(`${PDF_DIR}${encodeURIComponent(talk)}/${pdfName(title)}`, scope).href;
/** The cache name for `scope`. Pure. */
export const pdfCacheName = (scope: string): string => `${PDF_CACHE_PREFIX}${new URL(scope).pathname}`;

/** What the page needs to keep a PDF: its worker, its cache storage and its fetch (a stand-in in the tests). */
export interface KeepEnv {
  controller: unknown;
  caches: Pick<CacheStorage, 'open'> | undefined;
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
}
export const keepEnvOf = (w: Window): KeepEnv => ({ controller: w.navigator?.serviceWorker?.controller ?? null, caches: w.caches, fetch: (u, i) => w.fetch(u, i) });

/** Keeps `bytes` as the PDF of talk `talk` under `scope` and answers its address, checked through the worker; null when this page cannot (no worker in charge, no cache storage, the worker does not
 *  answer it with the kept file). Never throws. */
export async function keepPdf(env: KeepEnv, scope: string, talk: string, title: string, bytes: Uint8Array, made = ''): Promise<string | null> {
  if (!env.controller || !env.caches) return null;
  try {
    const url = pdfAddress(scope, talk, title), cache = await env.caches.open(pdfCacheName(scope));
    const headers = {
      'Content-Type': 'application/pdf',
      'Content-Length': String(bytes.length),
      'Content-Disposition': `inline; filename="${pdfName(title)}"`,
      'Cache-Control': 'no-store',
      [PDF_KEPT_HEADER]: '1',
      ...(made ? { [PDF_MADE_HEADER]: madeOf(made) } : {}),
    };
    // (the newest PDF_KEEP stay: this one, then the newest of the rest; keys() lists them in the order they were put)
    const old = (await cache.keys()).map((r) => r.url).filter((u) => u !== url);
    for (const u of old.slice(0, Math.max(0, old.length - (PDF_KEEP - 1)))) await cache.delete(u);
    await cache.put(url, new Response(new Blob([bytes as BlobPart], { type: 'application/pdf' }), { headers }));
    // (read back through the worker: an older worker without the route, or none, sends the address to the host, which answers with no kept file)
    return await answered(env, url) ? url : null;
  } catch { return null; }
}
/** Whether the worker answers `url` with the kept file. */
async function answered(env: KeepEnv, url: string): Promise<boolean> {
  const back = await env.fetch(url, { cache: 'no-store' });
  // (the body is not wanted: let it go, without waiting on it)
  back.body?.cancel().catch(() => undefined);
  return back.ok && back.headers.get(PDF_KEPT_HEADER) === '1' && /application\/pdf/.test(back.headers.get('content-type') ?? '');
}

/** The address of the PDF of talk `talk` this copy already keeps, made of `made`, or null: a second Print notes goes straight to it. Never throws. */
export async function findPdf(env: KeepEnv, scope: string, talk: string, made: string): Promise<string | null> {
  if (!made || !env.controller || !env.caches) return null;
  try {
    const cache = await env.caches.open(pdfCacheName(scope)), dir = new URL(`${PDF_DIR}${encodeURIComponent(talk)}/`, scope).href;
    for (const { url } of await cache.keys()) {
      if (!url.startsWith(dir) || (await cache.match(url))?.headers.get(PDF_MADE_HEADER) !== madeOf(made)) continue;
      if (await answered(env, url)) return url;
    }
  } catch { /* (it is made again) */ }
  return null;
}
