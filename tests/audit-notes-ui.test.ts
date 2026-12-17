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

test('the box has a caption, the choices as a form, a button, and the command in a box under them; an address can fill the box', () => {
  const m = mount();
  assert.match(m.el.text, /NOTES PAGES/);
  assert.match(m.el.text, /Which talks/);
  assert.match(m.el.text, /The 12 core talks/);
  assert.match(m.el.text, /Which pages of each talk/);
  assert.match(m.el.text, /What to save/);
  assert.match(m.el.text, /Page pictures and a PDF of each talk/);
  assert.equal(m.el.querySelectorAll('textarea').length, 1);
  assert.equal(m.go.textContent, 'Make notes');
  // (nothing to type: the form has already written a line that runs)
  assert.match(m.box.value, /^--talks circulation,sites,hvpg,.*,recompensation --pages first,middle,last --device letter --with-pdf$/);
  const a = mount({}, 'npm run notes-pages -- --talks hvpg');
  assert.equal(a.box.value, 'npm run notes-pages -- --talks hvpg');
});

test('choosing on the form writes the line into the box', () => {
  const m = mount();
  type Radio = { type: string; value: string; name: string; checked: boolean; onchange(): void };
  const choose = (group: 'nt' | 'np' | 'ns', value: string): void => {
    const r = m.el.querySelectorAll('input').map((i) => i as unknown as Radio).find((i) => i.type === 'radio' && i.name.startsWith(group) && i.value === value)!;
    r.checked = true; r.onchange();
  };
  choose('nt', 'all');
  assert.equal(m.box.value, '--talks all --pages first,middle,last --device letter --with-pdf');
  choose('np', 'all'); choose('ns', 'pdfs');
  assert.equal(m.box.value, '--talks all --device letter --pdf');
  choose('ns', 'pages');
  assert.equal(m.box.value, '--talks all --pages all --device letter');
});

test('an empty box, a line with no talks and an unknown flag are said in words, and the page keeps its screen', async () => {
  const m = mount();
  m.box.value = ''; await press(m);
  assert.match(m.out.text, /Nothing to run/);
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

test('ticking a talk picks "Choose talks" and writes the ticked talks in the talks\' own order', () => {
  const m = mount();
  const boxes = m.el.querySelectorAll('input').map((i) => i as unknown as { type: string; value: string; checked: boolean; onchange(): void }).filter((i) => i.type === 'checkbox');
  assert.ok(boxes.length > 30, 'one tick box a talk');
  const tick = (id: string): void => { const c = boxes.find((b) => b.value === id)!; c.checked = true; c.onchange(); };
  tick('tips-complete'); tick('hvpg');
  const order = deckOrder(), want = ['tips-complete', 'hvpg'].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  assert.equal(m.box.value, `--talks ${want.join(',')} --pages first,middle,last --device letter --with-pdf`);
});
