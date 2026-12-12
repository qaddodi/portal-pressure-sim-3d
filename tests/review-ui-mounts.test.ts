// The AI Review and AI Changes buttons, mounted: the real delivery (capture-deliver.ts) and the buttons' own panel (review-ui.ts) on a small stand-in for the page's DOM, with a run in storage.
// Proves the feature runs end to end where the packs' own tests (review-pack.test.ts) do not look: the offer, the progress line, the zips made behind it, the buttons and their words.
import { test } from 'node:test';
import assert from 'node:assert/strict';

interface El {
  id: string; className: string; type: string; hidden: boolean; disabled: boolean; textContent: string; onclick: (() => void) | null; children: El[]; style: { cssText: string };
  append(...c: El[]): void; getElementById?: never;
}
const mk = (): El => {
  const e: El = { id: '', className: '', type: '', hidden: false, disabled: false, textContent: '', onclick: null, children: [], style: { cssText: '' }, append(...c) { e.children.push(...c); } };
  return e;
};
const walk = (x: unknown): El[] => { const e = x as El; return [e, ...e.children.flatMap(walk)]; };
const body = mk();
const doc: Document = Object.assign(Object.create(null), { createElement: mk, getElementById: () => null, body, head: body, defaultView: {} });
// (the share sheet and download are never reached: no button is tapped here)
const { deliverUi } = await import('../src/ui/debug/audit/capture-deliver.ts');
const { aiUi } = await import('../src/ui/debug/audit/review-ui.ts');
const { memoryBaseline } = await import('../src/ui/debug/audit/review-baseline.ts');
const { memoryBackend, openSession } = await import('../src/ui/debug/audit/capture-store.ts');

const enc = new TextEncoder();
const tool = { async thumb(jpg: Uint8Array) { return { bytes: Uint8Array.of(1, 2, 3), type: 'image/webp', sig: new Uint8Array(256).fill(jpg[jpg.length - 1]!) }; } };
const state = (slide: string, text: string): Uint8Array => enc.encode(JSON.stringify({
  deck: 'd', deckTitle: 'Deck', stop: 2, beat: 1, beats: 1, title: slide, screen: '1200x820 at 1x', build: 'abc',
  cards: [], hits: [], state: { preset: 'p', x: { look: 'light' } }, snapshot: { ticket: { slide: { deck: 'd', slide, stop: 2, beat: 1, cards: text } } },
}));
const jpeg = (fill: number): Uint8Array => Uint8Array.from([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 3, 0, 4, 0, 1, 1, 0x11, 0, fill, fill, fill, fill]);
const session = async (slides: [string, string, number][]) => {
  const s = await openSession(memoryBackend(), { startedAt: 'x', build: 'b', words: 'w', sizes: ['mac'], zipName: 'z.zip' });
  await s.add([...slides.flatMap(([id, text, fill]) => [{ name: `mac/01-d/${id}.json`, data: state(id, text) }, { name: `mac/01-d/${id}.jpg`, data: jpeg(fill) }]), { name: 'README.txt', data: enc.encode('r') }]);
  return s;
};
const until = async (f: () => boolean): Promise<void> => { for (let i = 0; i < 200 && !f(); i++) await new Promise((ok) => setTimeout(ok, 5)); };
const buttons = (root: unknown): El[] => walk(root).filter((e) => e.type === 'button');

test('the buttons: AI Review is made behind the run and saves in one tap; AI Changes says why it is not there on the first run, and is there on the second', async () => {
  const be = memoryBaseline();
  const panel = aiUi(doc, { tool: () => tool, baseline: async () => be });
  const run1 = await session([['a', 'Slide a 5 mmHg', 10], ['b', 'Slide b', 20]]);
  panel.offer(run1, 'portal-pressure-capture-abc-mac.zip', new Date(), { live: () => true, partial: false });
  await until(() => buttons(panel.el).some((b) => /^AI Review \(/.test(b.textContent)));
  const [review, changes] = buttons(panel.el);
  assert.match(review!.textContent, /^AI Review \(\d/, 'the button names its size when the zip is ready');
  assert.equal(review!.disabled, false); assert.equal(typeof review!.onclick, 'function');
  assert.equal(changes!.hidden, true, 'no AI Changes on the first run');
  const texts = walk(panel.el).map((e) => e.textContent).join('\n');
  assert.match(texts, /2 slides/); assert.match(texts, /AI Changes: There is no earlier run/);
  // run two: one slide's words changed
  const run2 = await session([['a', 'Slide a 9 mmHg now', 10], ['b', 'Slide b', 20]]);
  panel.offer(run2, 'portal-pressure-capture-def-mac.zip', new Date(), { live: () => true, partial: false });
  await until(() => buttons(panel.el).some((b) => /^AI Changes \(/.test(b.textContent)));
  assert.match(buttons(panel.el)[1]!.textContent, /^AI Changes \(\d/);
  assert.match(walk(panel.el).map((e) => e.textContent).join('\n'), /1 changed, 0 new, 0 gone/);
  // a new run takes the old offer down
  panel.clear();
  assert.equal(panel.el.hidden, true); assert.ok(buttons(panel.el).every((b) => b.hidden && b.onclick === null));
});

test('a run with no slide states shows no AI buttons; an offer that is no longer the one on screen shows nothing', async () => {
  const panel = aiUi(doc, { tool: () => tool, baseline: async () => memoryBaseline() });
  const none = await openSession(memoryBackend(), { startedAt: 'x', build: 'b', words: 'w', sizes: [], zipName: 'z.zip' });
  await none.add([{ name: 'README.txt', data: enc.encode('r') }]);
  panel.offer(none, 'x.zip', new Date(), { live: () => true });
  assert.equal(panel.el.hidden, true);
  const gone = await session([['a', 'A', 1]]);
  let on = true;
  panel.offer(gone, 'x.zip', new Date(), { live: () => on });
  on = false; panel.clear();
  await new Promise((ok) => setTimeout(ok, 50));
  assert.ok(buttons(panel.el).every((b) => b.hidden), 'nothing comes back after the offer was taken down');
});

test('the delivery carries the AI buttons beside Brief, Contact sheets and Full export, and offers them for a run with states', async () => {
  const d = deliverUi(doc);
  const run = await session([['a', 'Slide a', 10]]);
  d.offer(run, 'portal-pressure-capture-abc-mac.zip', new Date(), undefined, { partial: true });
  await until(() => buttons(d.el).some((b) => /^AI Review \(/.test(b.textContent)));
  const labels = buttons(d.el).map((b) => b.textContent).filter(Boolean);
  assert.ok(labels.some((t) => /^AI Review \(/.test(t)), `AI Review is offered: ${labels.join(' | ')}`);
  assert.ok(labels.some((t) => /^Full export/.test(t)), 'the full export is still there');
  d.clear();
  assert.ok(buttons(d.el).filter((b) => /^AI /.test(b.textContent)).every((b) => b.hidden && b.onclick === null), 'a new run takes the AI buttons down with the rest');
});
