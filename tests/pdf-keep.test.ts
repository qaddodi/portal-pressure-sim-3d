// Print notes' PDF has an address that lasts while it is shown (15 Dec 2026, Mohammad: "when I try to download it or print it it doesn't really work", on more than one browser).
// The rule: the notes tab never goes to a blob: address of its own making when the page's service worker can keep the PDF, because that address dies with the page the moment the tab leaves it,
// and every later read of it by the viewer (Download, Share, Print, reload) finds nothing. src/ui/deck/pdf-keep.ts, scripts/pwa.mjs (the worker's route; tests/pwa.test.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPdf, keepPdf, pdfAddress, pdfName, pdfCacheName, PDF_KEEP, PDF_KEPT_HEADER, type KeepEnv } from '../src/ui/deck/pdf-keep.ts';

const SCOPE = 'https://x.test/portal-pressure-sim-3d/preview/';
/** A page with cache storage, a worker in charge that answers the kept PDFs as scripts/pwa.mjs does (or not, `route` false: an older worker or none), and a host that has no such file. */
function page(o: { controller?: boolean; route?: boolean } = {}) {
  const store = new Map<string, Map<string, Response>>();
  const caches = {
    open: async (n: string) => {
      if (!store.has(n)) store.set(n, new Map());
      const m = store.get(n)!;
      return { keys: async () => [...m.keys()].map((url) => ({ url })), delete: async (u: string) => m.delete(u), put: async (u: string, r: Response) => { m.set(u, r); }, match: async (u: string) => m.get(u) };
    },
  } as unknown as KeepEnv['caches'];
  const asked: string[] = [];
  const fetch = async (u: string): Promise<Response> => {
    asked.push(u);
    const hit = o.route === false ? undefined : store.get(pdfCacheName(SCOPE))?.get(u);
    return hit ? hit.clone() : new Response('<html>404</html>', { status: 404, headers: { 'content-type': 'text/html' } });
  };
  return { env: { controller: o.controller === false ? null : {}, caches, fetch } as KeepEnv, store, asked };
}
const bytes = new TextEncoder().encode('%PDF-1.5\n%%EOF\n');

test('the address is a real file of the site with the talk\'s own file name, not a random one', () => {
  assert.equal(pdfName('The portal circulation'), 'the-portal-circulation-lecture-notes.pdf');
  assert.equal(pdfAddress(SCOPE, 'circulation', 'The portal circulation'), `${SCOPE}notes-pdf/circulation/the-portal-circulation-lecture-notes.pdf`);
  assert.equal(pdfCacheName(SCOPE), 'pps3d-notes@/portal-pressure-sim-3d/preview/');
  assert.ok(!pdfCacheName(SCOPE).startsWith('pps3d@'), 'never in a build\'s cache: an update or the build pill would drop a PDF a tab is showing');
});

test('a page whose worker keeps PDFs gets the lasting address, read back through the worker as a PDF with its name', async () => {
  const p = page();
  const url = await keepPdf(p.env, SCOPE, 'circulation', 'The portal circulation', bytes);
  assert.equal(url, pdfAddress(SCOPE, 'circulation', 'The portal circulation'));
  assert.deepEqual(p.asked, [url], 'checked through the worker before the tab goes there');
  const kept = p.store.get(pdfCacheName(SCOPE))!.get(url!)!;
  assert.equal(kept.headers.get('content-type'), 'application/pdf');
  assert.equal(kept.headers.get(PDF_KEPT_HEADER), '1');
  assert.match(kept.headers.get('content-disposition') ?? '', /^inline; filename="the-portal-circulation-lecture-notes\.pdf"$/);
  assert.deepEqual(new Uint8Array(await kept.clone().arrayBuffer()), bytes);
});

test('no worker in charge, no cache storage, or a worker without the route (the host answers): no address, so the tab takes the blob as before', async () => {
  assert.equal(await keepPdf(page({ controller: false }).env, SCOPE, 'a', 'A', bytes), null);
  assert.equal(await keepPdf({ ...page().env, caches: undefined }, SCOPE, 'a', 'A', bytes), null);
  assert.equal(await keepPdf(page({ route: false }).env, SCOPE, 'a', 'A', bytes), null, 'an older worker sends the address to the host: its 404 page is not the PDF');
  const html = page(); html.env.fetch = async () => new Response('<html>app</html>', { status: 200, headers: { 'content-type': 'text/html' } });
  assert.equal(await keepPdf(html.env, SCOPE, 'a', 'A', bytes), null, 'a dev server\'s index page answers 200: still not the kept PDF');
  const broken = page(); broken.env.fetch = async () => { throw new Error('offline'); };
  assert.equal(await keepPdf(broken.env, SCOPE, 'a', 'A', bytes), null, 'never throws');
});

test('a device keeps the newest few PDFs, and printing the same talk again replaces its own', async () => {
  const p = page();
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) await keepPdf(p.env, SCOPE, id, id.toUpperCase(), bytes);
  await keepPdf(p.env, SCOPE, 'f', 'F', bytes);
  const left = [...p.store.get(pdfCacheName(SCOPE))!.keys()].map((u) => u.split('/').at(-2));
  assert.equal(left.length, PDF_KEEP);
  assert.deepEqual(left, ['c', 'd', 'e', 'f']);
});

test('Print notes goes to the lasting address when the page can keep it, and to a blob only when it cannot', async () => {
  const { showPdf } = await import('../src/ui/deck/notes-pdf.ts');
  const tab = () => { const went: string[] = []; return { went, win: { location: { href: `${SCOPE}?notes=circulation&tab`, replace: (u: string) => { went.push(u); } } } as unknown as Pick<Window, 'location'> }; };
  const blob = () => 'blob:https://x.test/0f3c';
  const a = tab();
  assert.equal(await showPdf(a.win, bytes, 'circulation', 'The portal circulation', page().env, blob), `${SCOPE}notes-pdf/circulation/the-portal-circulation-lecture-notes.pdf`);
  assert.deepEqual(a.went, [`${SCOPE}notes-pdf/circulation/the-portal-circulation-lecture-notes.pdf`], 'the tab goes to the lasting address, never a blob of its own');
  for (const env of [page({ controller: false }).env, page({ route: false }).env]) {
    const b = tab();
    await showPdf(b.win, bytes, 'circulation', 'The portal circulation', env, blob);
    assert.deepEqual(b.went, ['blob:https://x.test/0f3c'], 'no worker to keep it: the blob, as before');
  }
});

test('a second Print notes finds the finished PDF only while it was made of the same build and words, and the worker answers it', async () => {
  const p = page(), made = 'preview@abc|circulation|', url = await keepPdf(p.env, SCOPE, 'circulation', 'The portal circulation', bytes, made);
  assert.ok(url);
  assert.equal(await findPdf(p.env, SCOPE, 'circulation', made), url);
  assert.equal(await findPdf(p.env, SCOPE, 'circulation', 'preview@def|circulation|'), null, 'a new build draws it again');
  assert.equal(await findPdf(p.env, SCOPE, 'circ', made), null, 'another talk whose id begins alike is not it');
  assert.equal(await findPdf(p.env, SCOPE, 'circulation', ''), null, 'a local run keeps nothing');
  assert.equal(await findPdf({ ...p.env, controller: null }, SCOPE, 'circulation', made), null, 'no worker in charge: the address would answer nothing');
  await keepPdf(p.env, SCOPE, 'hvpg', 'HVPG', bytes);
  assert.equal(await findPdf(p.env, SCOPE, 'hvpg', made), null, 'one with a figure missing says nothing of what it was made of, so it is made again');
  p.env.fetch = async () => { throw new Error('offline'); };
  assert.equal(await findPdf(p.env, SCOPE, 'circulation', made), null, 'never throws');
});
