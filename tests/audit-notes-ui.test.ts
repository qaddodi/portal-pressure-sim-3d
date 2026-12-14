// ?audit's Notes pages box (src/ui/debug/audit/notes-ui.ts), mounted on the stand-in DOM: what it says to a line that cannot be read, to `--list` and to a talk that is not there, and that it
// asks the page for the screen only for a line that will run. (The run itself draws figures and sheets in a browser: tests/audit-notes-*.test.ts hold its pure parts.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, type FakeEl } from './fr-fake-dom.ts';

const root = installFakeDom();
Object.assign(document, { getElementById: () => null, head: root, body: root });
const { notesUi, listWords } = await import('../src/ui/debug/audit/notes-ui.ts');
const { deckOrder } = await import('../src/decks/registry.ts');

function mount(over: { begin?: () => boolean } = {}, initial = '') {
  const said: string[] = [], calls: string[] = [];
  const kit = {
    win: globalThis as unknown as Window, prog: {} as never, status: (t: string) => { said.push(t); },
    begin: () => { calls.push('begin'); return over.begin ? over.begin() : true; }, end: () => { calls.push('end'); }, stopped: () => false,
    placeFrame: () => () => undefined,
  };
  const ui = notesUi(document as unknown as Document, kit, initial), el = ui.el as unknown as FakeEl;
  const box = el.querySelector('textarea')!, go = el.querySelector('button')! as unknown as { onclick(): void; textContent: string };
  const out = el.children.at(-1)!;
  return { el, box, go, out, said, calls };
}
const press = async (m: ReturnType<typeof mount>): Promise<void> => { m.go.onclick(); await new Promise((ok) => setTimeout(ok, 20)); };

test('the box has a caption, a hint that names the flags, one text area with the example and one button; an address can fill it', () => {
  const m = mount({}, 'npm run notes-pages -- --talks hvpg');
  assert.match(m.el.text, /NOTES PAGES/);
  assert.match(m.el.text, /--talks ids\|all\|random:N, --pages first,middle,last,1,3-5, --random-pages N, --device letter\|iphone\|both/);
  assert.equal(m.el.querySelectorAll('textarea').length, 1);
  assert.equal(m.box.value, 'npm run notes-pages -- --talks hvpg');
  assert.equal(m.go.textContent, 'Make notes pages');
});

test('an empty box, a line with no talks and an unknown flag are said in words, and the page keeps its screen', async () => {
  const m = mount();
  await press(m);
  assert.match(m.out.text, /Paste a command first/);
  m.box.value = '--pages first'; await press(m);
  assert.match(m.out.text, /--talks is needed/);
  m.box.value = '--talks hvpg --colour red'; await press(m);
  assert.match(m.out.text, /Unknown option --colour/);
  m.box.value = '--talks no-such-talk'; await press(m);
  assert.match(m.out.text, /no talk "no-such-talk"/);
  assert.match(m.said.at(-1)!, /no talk "no-such-talk"/);
  assert.deepEqual(m.calls, [], 'a line that cannot run never takes the screen');
});

test('--list names every talk the command knows', async () => {
  const m = mount();
  m.box.value = 'npm run notes-pages -- --list'; await press(m);
  assert.equal(m.out.text, listWords(deckOrder()));
  assert.ok(deckOrder().length > 20 && m.out.text.includes('tips-complete'));
});

test('a line that will run asks the page for the screen; a page that is busy says so and nothing starts', async () => {
  const m = mount({ begin: () => false });
  m.box.value = '--talks hvpg --pages first'; await press(m);
  assert.deepEqual(m.calls, ['begin']);
  assert.match(m.out.text, /Another run is going/);
});
