// A timeline whose day 0 looks like its days done prints one figure with a note (14 Dec 2026, critic round 7: Budd-Chiari anticoagulation, the meal slides).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alikeNamed, foldButtons, foldedOf, lookAlike, noteOf, noteOfSvg, numbersOf, panelNote, partnerOf, withNote } from '../src/ui/deck/figures/pair-alike.ts';
import { panelsOf } from '../src/ui/deck/figures/group.ts';
import { sameAs, ownFigure } from '../src/ui/deck/figures/states.ts';

const fig = (label: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" role="img" aria-label="${label}"><rect/></svg>`;
const still = { mean: 0.7, share: 0 };

test('pictures that move by less than a person sees, with names that read within a tenth, look alike', () => {
  assert.equal(lookAlike(still, fig('Anticoagulation first: Portal, vein, 24.0, L'), fig('Anticoagulation first: Portal, vein, 23.9, L')), true);
});

test('a picture that moved, or a number that moved, does not', () => {
  assert.equal(lookAlike({ mean: 9, share: 0.08 }, fig('Portal vein 24.0'), fig('Portal vein 23.9')), false);
  assert.equal(lookAlike({ mean: 2.9, share: 0.02 }, fig('Portal vein 24.0'), fig('Portal vein 23.9')), false);
  assert.equal(lookAlike(still, fig('Portal vein 33.0'), fig('Portal vein 25.7')), false);
  assert.equal(lookAlike(still, fig('Portal vein 33.0'), fig('Portal vein')), false);
  assert.equal(lookAlike(null, fig('a'), fig('a')), false);
});

test('the numbers a figure names are read from its label', () => {
  assert.deepEqual(numbersOf(fig('Portal, vein, 24.0, Right, atrium, 4.4, E, S')), [24, 4.4]);
});

test('the note says what the pair is, in the two captions\' words', () => {
  assert.equal(noteOf('Day 0: Diagnosis', '2 months later'), 'The drawing looks the same from diagnosis to 2 months later.');
  assert.equal(noteOf('Day 0: Fasting', 'After a meal'), 'The drawing looks the same from fasting to after a meal.');
  assert.equal(noteOf('Day 0', '3 months later'), 'The drawing looks the same from the start to 3 months later.');
  assert.equal(noteOf('Day 0: TIPS open', 'Closed'), 'The drawing looks the same from TIPS open to closed.');
});

test('the note survives the figure and a quote in it does not break the tag', () => {
  const s = withNote(fig('x'), 'The drawing looks the same from day 0 (a "b" & c) to d.');
  assert.equal(noteOfSvg(s), 'The drawing looks the same from day 0 (a "b" & c) to d.');
  assert.ok(s.startsWith('<svg data-note='));
});

test('only the day 0 ask of a two-figure timeline block has a partner: the days done', () => {
  const asks = [
    { block: 'a', of: 'a', at: { k: 'rest' as const, rest: 'start' as const } },
    { block: 'a#2', of: 'a', at: { k: 'rest' as const, rest: 'end' as const } },
    { block: 'b', of: 'b', at: { k: 'rest' as const, rest: 'start' as const } },
    { block: 'b#2', of: 'b', at: { k: 'view' as const, n: 1 } },
    { block: 'b#3', of: 'b', at: { k: 'view' as const, n: 2 } },
  ];
  assert.equal(partnerOf(asks, 0), 1);
  assert.equal(partnerOf(asks, 1), -1);
  assert.equal(partnerOf(asks, 2), -1);
});

test('a folded pair prints as the days done alone: the day 0 slot is a mark of it, and the figure is found through it', () => {
  const end = withNote(fig('Portal vein 23.9'), 'The drawing looks the same from day 0 to 2 months later.');
  const figures = new Map<string, string>([['a', sameAs('a#2', true)], ['a#2', end]]);
  assert.deepEqual(panelsOf(figures, 'a'), [end]);
  assert.equal(ownFigure(figures, 'a'), end);
});

test('a timeline whose chart draws the ascites is never folded into "the drawing looks the same" (choose treatment, the DIPS)', async () => {
  const { chartsAscites } = await import('../src/ui/deck/figures/pair-alike.ts');
  const { setCopied } = await import('../src/decks/hp/copied-of.ts');
  setCopied({ id: 'x-asc', slides: [{ id: 'a', tool: { kind: 'flowtime', lines: ['asc', 'liver'] } }, { id: 'b', tool: { kind: 'flowtime', lines: ['liver'] } }] } as unknown as Parameters<typeof setCopied>[0]);
  assert.equal(chartsAscites('x-asc', 'a'), true);
  assert.equal(chartsAscites('x-asc', 'b'), false);
  assert.equal(chartsAscites('x-asc', 'none'), false);
  assert.equal(chartsAscites('no-such-deck', 'a'), false);
});

test('a stiffness slide\'s legend names the probe, not the portal veins (audit item 6d)', async () => {
  const { legendOf } = await import('../src/ui/deck/figures/legend.ts');
  const base = { view: 'body', shot: null, lens: null, key: null, names: ['Liver'] } as unknown as Parameters<typeof legendOf>[0];
  assert.match(legendOf({ ...base, tool: 'fibroscan' }).title, /elastography/i);
  assert.doesNotMatch(legendOf({ ...base, tool: null }).title, /elastography/i);
});

test('a question slide whose SAAG map names no case prints no map (first tap, audit item 6b)', async () => {
  const { emptyMap } = await import('../src/ui/deck/figures/pair-alike.ts');
  assert.equal(emptyMap({ kind: 'saag' }, true), true);
  assert.equal(emptyMap({ kind: 'saag', of: [{}] }, true), false);
  assert.equal(emptyMap({ kind: 'saag', own: 'heart' }, true), false);
  assert.equal(emptyMap({ kind: 'saag' }, false), false);
  assert.equal(emptyMap({ kind: 'trace' }, true), false);
});

// A block's one picture that only repeats an earlier block's prints no second time (17 Dec 2026 review, kind I: Circulation's portal bed twice, the second with fewer names).
import { isSingle, nameNumbers, repeatsOf } from '../src/ui/deck/figures/pair-alike.ts';

test('a later picture repeats an earlier one when it looks the same and its names are all names the earlier has', () => {
  const early = fig('When is the portal pressure too high?: Portal, vein, 19.4, Sinusoids, 18.1, Varices, 16.2, RA, 4.3');
  assert.deepEqual(nameNumbers(early), [19.4, 18.1, 16.2, 4.3], 'the title is no name: the numbers are read after its colon');
  assert.equal(repeatsOf({ mean: 0, share: 0 }, early, fig('The HVPG crosses 5, then 10 mmHg, as fibrosis progresses: Portal, vein, 19.4, Sinusoids, 18.1, RA, 4.3')), true);
  assert.equal(repeatsOf({ mean: 0, share: 0 }, early, fig('Another: Portal, vein, 19.4, Sinusoids, 18.1, Spleen, 22.0')), false, 'a name the earlier does not have is news');
  assert.equal(repeatsOf({ mean: 5, share: 0.05 }, early, early), false, 'a picture that moved is another picture');
  assert.equal(repeatsOf(null, early, early), false);
});

test('only the one figure of a block is folded: a timeline, button, view or step figure always prints', () => {
  const end = { of: 'a', at: { k: 'end' }, button: undefined, label: null } as never;
  assert.equal(isSingle([end], 0), true);
  assert.equal(isSingle([end, { of: 'a', at: { k: 'end' }, label: 'Portal tract' } as never], 0), false);
  assert.equal(isSingle([{ of: 'a', at: { k: 'rest', rest: 'start' }, label: null } as never], 0), false);
});

// The endoscopy circle drawn again from the same scene prints once (17 Dec review, kind I: variceal-bleed Figs. 2, 4, 7, 11, 13): the first slide in the talk's order keeps it.
test('a scope picture that only repeats an earlier slide\'s is dropped, in the talk\'s order, the first kept', async () => {
  const { foldInstruments } = await import('../src/ui/deck/figures/pair-alike.ts');
  const scope = (n: string): string => `<svg aria-label="Endoscopic view of the distal esophagus"><i>${n}</i></svg>`;
  const figures = new Map([['scope:late', scope('1')], ['scope:early', scope('2')], ['scope:other', scope('3')], ['abdomen:early', '<svg aria-label="x"></svg>'], ['plain', '<svg></svg>']]);
  const alike = (a: string, b: string) => Promise.resolve(a.includes('<i>2</i>') && b.includes('<i>1</i>') ? { mean: 0.5, share: 0 } : { mean: 20, share: 0.5 });
  const out = await foldInstruments(['early', 'other', 'late'], figures, alike);
  assert.deepEqual([...out.keys()].sort(), ['abdomen:early', 'plain', 'scope:early', 'scope:other']);
});

test('compare buttons whose pictures look alike print once, the kept one carrying the note of every button it stands for (Day Fig. 7)', async () => {
  const { foldButtons } = await import('../src/ui/deck/figures/pair-alike.ts');
  const asks = [0, 1, 2].map((k) => ({ block: k ? `breath#${k + 1}` : 'breath', of: 'breath', label: ['Quiet breathing', 'Deep breathing', 'Strain'][k]!, button: { k, of: 3, label: '', own: k === 1 } }));
  const panel = (k: number, n: number): string => `<svg data-panel="${asks[k]!.label}" aria-label="Pressure: Portal, vein, ${n}"><rect/></svg>`;
  const kept = new Map<number, string>(), folded = new Map<number, string[]>(), took = new Map<number, string | null>();
  const same = async (): Promise<{ mean: number; share: number }> => ({ mean: 0, share: 0 });
  const run = (i: number, svg: string) => foldButtons(asks, i, svg, kept, folded, (j, v) => { took.set(j, v); }, same);
  assert.equal(await run(0, panel(0, 19)), panel(0, 19));
  assert.equal(await run(1, panel(1, 19)), sameAs('breath', true));
  assert.equal(noteOfSvg(took.get(0)!), 'The drawing looks the same for quiet breathing and deep breathing.');
  assert.equal(await run(2, panel(2, 19)), sameAs('breath'));
  assert.equal(noteOfSvg(took.get(0)!), 'The drawing looks the same for quiet breathing, deep breathing and strain.');
  assert.equal(await run(2, panel(2, 25)), panel(2, 25), 'a button whose names read other numbers stays');
  assert.equal(alikeNamed(still, fig('What treats the cause?: S, P'), fig('What treats the cause?, Partial embolization, 4 weeks on: S, P')), true, 'a number in the button\'s own words is no name');
});

test('a slider whose stops draw one picture prints it once, the kept stop carrying the words of every stop it stands for (Congestion Fig. 8: five panels, none to severe)', async () => {
  const { foldSliders } = await import('../src/ui/deck/figures/pair-alike.ts');
  const words = ['None', '¼', '½', '¾', 'Severe'];
  const asks = words.map((_, k) => ({ block: k ? `tr#${k + 1}` : 'tr', of: 'tr', at: { k: 'slider' as const, x: k / 4, n: k + 1, of: 5 } }));
  const panel = (k: number, ra: number): string => `<svg xmlns="http://www.w3.org/2000/svg" data-setting="Tricuspid regurgitation" data-setting-value="${words[k]}" aria-label="Tricuspid regurgitation: ${['None', '1⁄4', '1⁄2', '3⁄4', 'Severe'][k]}; RA 17.${k} mmHg. What does it do?: Right, atrium, ${ra}, mmHg"><rect/></svg>`;
  const kept = new Map<number, string>(), folded = new Map<number, string[]>(), took = new Map<number, string | null>();
  const same = async (): Promise<{ mean: number; share: number }> => ({ mean: 0, share: 0 });
  const run = (i: number, svg: string) => foldSliders(asks, i, svg, kept, folded, (j, v) => { took.set(j, v); }, same);
  assert.equal(await run(0, panel(0, 14)), panel(0, 14));
  assert.equal(await run(1, panel(1, 14)), sameAs('tr'), 'the same drawing and names: a mark of the first');
  assert.equal(await run(2, panel(2, 14)), sameAs('tr'));
  assert.equal(noteOfSvg(took.get(0)!), 'The drawing looks the same for none, ¼ and ½.');
  assert.deepEqual(foldedOf(took.get(0)!), ['¼', '½'], 'the panel names the stops it stands for');
  assert.equal(await run(4, panel(4, 16)), panel(4, 16), 'a stop whose names read another number stays (the 1 and 4 of a fraction in its label are no name)');
  const moved = async (): Promise<{ mean: number; share: number }> => ({ mean: 9, share: 0.2 });
  assert.equal(await foldSliders(asks, 3, panel(3, 14), kept, folded, () => { /* none */ }, moved), panel(3, 14), 'a stop whose picture moved stays');
  // (the printed panels close up: the folded ones are never printed)
  const figs = new Map([['tr', took.get(0)!], ['tr#2', sameAs('tr')], ['tr#3', sameAs('tr')], ['tr#4', panel(3, 14)], ['tr#5', panel(4, 16)]]);
  assert.equal(panelsOf(figs, 'tr').length, 3);
  assert.equal(await foldSliders([{ block: 'b', of: 'b', at: { k: 'end' } }], 0, fig('x'), new Map(), new Map(), () => { /* none */ }, same), fig('x'), 'a figure that is no slider stop is left alone');
});

test('a note that buttons look alike names the panel the page prints, never a button it does not (gastric-varices Fig. 11)', async () => {
  const labels = ['Spleen in place', 'Partial embolization, 4 weeks on'];
  const asks = labels.map((label, k) => ({ block: k ? `sp#${k + 1}` : 'sp', of: 'sp', label, button: { k, of: 2, label, own: k === 0 } }));
  const panel = (k: number): string => `<svg data-panel="${labels[k]}" aria-label="Pressure: Portal, vein, 19"><rect/></svg>`;
  const kept = new Map<number, string>(), folded = new Map<number, string[]>(), took = new Map<number, string | null>();
  const same = async (): Promise<{ mean: number; share: number }> => ({ mean: 0, share: 0 });
  const run = (i: number, svg: string) => foldButtons(asks, i, svg, kept, folded, (j, v) => { took.set(j, v); }, same);
  assert.equal(await run(0, panel(0)), panel(0));
  assert.equal(await run(1, panel(1)), sameAs('sp'));
  const out = took.get(0)!;
  assert.deepEqual(foldedOf(out), ['Partial embolization, 4 weeks on']);
  assert.equal(noteOfSvg(out), 'The drawing looks the same for spleen in place and partial embolization, 4 weeks on.', 'the one-figure sentence stays for a block that prints one picture');
  assert.equal(panelNote('a', foldedOf(out)), 'Panel a also stands for partial embolization, 4 weeks on, which looks the same.');
  assert.equal(panelNote('b', ['Quiet', 'Deep']), 'Panel b also stands for quiet and deep, which look the same.');
  assert.equal(panelNote('a', []), '');
  // (a note laid over an older one replaces it whole)
  const twice = withNote(out.replace(/^<svg data-note="[^"]*"(?: data-folded="[^"]*")? /, '<svg '), 'x', ['y']);
  assert.deepEqual(foldedOf(twice), ['y']);
});

