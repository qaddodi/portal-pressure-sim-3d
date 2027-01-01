// The search's commands: the list (parity/inventory.json, through strings.generated.ts) with the work behind each. A command whose work is not in the 3D app yet
// stays in the list (type "tips 8" and it is there) and says so when run; the empty field offers only what works.
import { UI } from '../strings.generated.ts';
import { norm, type Command } from './match.ts';
import { useShell, openGuide } from '../shell/store.ts';
import { sceneApi } from '../../scene/api.ts';
import type { SlideRow } from './chunks.ts';
import type { LensId } from '../../scene/lenses/model.ts';
import { isWiredCommand, TESTS_PANE } from './wired.ts';
import { useSettings } from '../../state/settings.ts';
import { LOOK_IDS, type LookId } from '../../looks/looks.ts';
import { runFeature, type FeatureId } from '../shell/features.ts';
import { goToView, refitFigure } from '../shell/view-actions.ts';
import { VIEWS, VIEW_WORDS, viewCommandTitle } from '../shell/views.ts';
import { jump, restart } from '../shell/transport.ts';
import { loadPatient } from '../patients/index.ts';
import { PLAYABLE } from '../menu/library.ts';
import { lensToast } from '../shell/words.ts';
import { notYet } from '../shell/words.ts';
import { useTests } from '../tests/store.ts';
import { setDopplerProbe } from '../tests/doppler/probe-state.ts';
import { BUILT_PANES } from '../tests/panes.ts';
import { paneShown } from '../tests/pane-shown.ts';
import { commandWork, commandOffered } from '../treat/palette-orders.ts';
import { appEnv } from '../treat/env.ts';
import { goTo, GO_TO } from './goto.ts';
import { shareView, notes } from '../talk/library.ts';
import { HISTORIES } from '../histories/index.generated.ts';
import { stopTalk } from '../shell/talk.ts';
import { talkOn } from '../../state/deck.ts';
import { askDays, askedParams, askOrder, askPatient, askSlide, type Answer } from '../deck/aside.ts';
import { dryRun } from '../action/params.ts';
import { said, daysWords } from './say.ts';
export interface Extra extends Command {
  wired: boolean; deck?: string;
  /** in a talk: opens it as an aside; says what came of it */
  ask?: (n: number | null) => Promise<Answer>;
}

const DAYS: Record<string, number> = { '+1 week': 7, '+1 month': 30, '+6 months': 180, '+1 year': 365 };
const FEATURE_OF: Record<string, FeatureId> = { 'Undo the last change': 'undo', 'Compare from here': 'compare', Tests: 'tests', 'Doppler of the portal vein': 'tests', Endoscopy: 'tests' };

/** The work behind a command, or null where it is not in the 3D app yet. */
export function work(group: string, title: string): ((n: number | null) => void) | null {
  const sh = () => useShell.getState();
  if (group === 'Tests') {
    const pane = TESTS_PANE[title];
    // (palette.js: the Doppler command puts the probe on the portal trunk first)
    if (pane && BUILT_PANES.includes(pane)) return () => { if (title === 'Doppler of the portal vein') setDopplerProbe('PV_TRUNK'); useTests.getState().show(pane); };
  }
  if (group === 'Time') {
    if (title in DAYS) return () => jump(DAYS[title]);
    if (title === 'Until something happens') return () => jump('event');
    if (title === 'Restart this patient') return () => restart();
  }
  if (group === 'Go to' && GO_TO.has(title)) return () => { const v = useShell.getState().view; if (v === 'lobule' || v === 'sinusoid') goToView('anatomic'); goTo(title); };   // (from inside the lobule or the sinusoid the figure goes back to the body, where the structure is)
  if (group === 'Treat' || group === 'Change') return commandWork(appEnv, group, title);
  if (group === 'View') {
    const lens = UI.lenses.find((l) => title === `Colored by ${l.name.toLowerCase()}`);
    if (lens) return () => { sceneApi.setLens(lens.id as LensId); sh().say(lensToast(lens.name, lens.note)); };
    const view = VIEWS.find((v) => title === viewCommandTitle(v.id));
    if (view) return () => { goToView(view.id); };   // (every view of the one list, the sinusoid too)
    if (title === 'Tests') return () => { runFeature('tests', title); };   // (ctx.instruments: the Tests card, up or down)
  }
  if (group === 'App') {
    // Home: back to the start of free play, from wherever the person is (a talk ends, the sheets close, the figure is the body again, fitted)
    if (title === 'Home') return () => { if (talkOn()) { stopTalk(); return; } sh().closeAll(); goToView('anatomic'); refitFigure(); };
    if (title === 'Reset everything') return () => sh().showDialog('reset');
    if (title === 'Guide and shortcuts') return () => openGuide(null);
    if (title === 'Appearance: light or dark') return () => { const s = useSettings.getState(); s.setLook(document.documentElement.dataset.look === 'light' || document.documentElement.dataset.look === 'soft' ? 'dark' : 'light'); };
    const look = LOOK_IDS.find((id) => title === `Appearance: ${UI.looks.find((l) => l.id === id)!.name}`);
    if (look) return () => useSettings.getState().setLook(look as LookId);
    if (title === 'Copy link to this view') return () => shareView();   // (the share link: patient, settings, view, selection, camera; the menu's Copy link is the same one)
  }
  return null;
}

/** In a talk a patient, an order, days ahead or a slide opens as an aside (deck/aside.ts), so the slide's own card never stands over another patient. Null: the command does as it always does. */
function asideRun(c: Extra): ((n: number | null) => Promise<Answer>) | null {
  if (c.slide) { const { deck, id } = c.slide; return () => askSlide(deck, id); }
  const words = (n: number | null): string => said(c, n, askedParams()).say;
  if (c.group === 'Treat' || c.group === 'Change') return (n) => askOrder(c.group, c.title, n, words(n));
  if (c.group === 'Time' && (c.time || c.title in DAYS)) return (n) => { const d = c.time ? n ?? 0 : DAYS[c.title]!; return askDays(d, `${daysWords(d)} later`); };
  const preset = c.group === 'Patient' ? UI.presets.find((p) => p.label === c.title) : undefined;
  return preset ? () => askPatient(preset.id, preset.label) : null;
}
/** A question whose answer is the patient already on show. */
export const SAME = 'That changes nothing for this patient.';
/** The rows a talk leaves out: each puts a patient of its own on the figure for good, under the slide. */
const NOT_IN_TALK = (c: Extra): boolean => c.group === 'History' || (c.group === 'App' && c.title === 'From readings')
  || (c.group === 'Time' && (c.title === 'Restart this patient' || c.title === 'Until something happens'));
type Start = (deckId: string, at?: number, slideId?: string | null) => void;

/** Every command the search offers now. In a talk they are read against the patient of the slide on show, and `ask` is what a phone waits on. */
export function buildCommands(start: Start, slides: readonly SlideRow[] = []): Extra[] {
  if (!talkOn()) return allCommands(start, slides);
  const params = askedParams();
  let out: Extra[] = [];
  if (params) dryRun(params, () => { out = allCommands(start, slides); }); else out = allCommands(start, slides);
  return out.filter((c) => !NOT_IN_TALK(c)).map((c) => {
    const ask = asideRun(c);
    return ask ? { ...c, ask, run: (n) => { void ask(n).then((a) => { if (a === 'same') useShell.getState().say(SAME); }); } } : c;
  });
}

/** Every command the search offers, with the work behind it where there is some. Rebuilt on open (cheap: a few hundred rows). */
function allCommands(start: Start, slides: readonly SlideRow[]): Extra[] {
  const out: Extra[] = [];
  const add = (group: string, title: string, run: ((n: number | null) => void) | null, kw: string, num: string | null, hint: string, feat?: FeatureId) => {
    out.push({ group, title, kw: norm(`${title} ${kw}`), num, hint, wired: isWiredCommand(group, title), run: run ?? (() => { if (feat) runFeature(feat, title); else useShell.getState().say(notYet(title)); }) });
  };
  for (const c of UI.search.commands) {
    if ((c.group === 'Treat' || c.group === 'Change') && !commandOffered(c.group, c.title)) continue;   // (a take-down is offered only for what is in place)
    if (c.group === 'Tests' && !paneShown(TESTS_PANE[c.title]!)) continue;
    if (c.group === 'App' && c.title.startsWith('Appearance: ')) { const l = UI.looks.find((x) => c.title === `Appearance: ${x.name}`); add(c.group, c.title, work(c.group, c.title), `theme look color colour palette ${l && l.id !== 'light' && l.id !== 'soft' ? 'dark' : l?.id ?? ''} ${l?.id === 'navy' || l?.id === 'black' ? l.id : ''}`, null, ''); continue; }
    if (c.group === 'View' && c.title.startsWith('Colored by ')) { const l = UI.lenses.find((x) => c.title === `Colored by ${x.name.toLowerCase()}`); add(c.group, c.title, work(c.group, c.title), `color colour lens ${l?.note ?? ''}`, null, ''); continue; }
    const view = c.group === 'View' ? VIEWS.find((v) => c.title === viewCommandTitle(v.id)) : undefined;
    add(c.group, c.title, work(c.group, c.title), view ? `${c.kw} ${VIEW_WORDS[view.id]}` : c.kw, c.num, c.hint, FEATURE_OF[c.title]);
  }
  // Every figure view is a command, whether or not the inventory lists it (it stops at the lobule; the sinusoid is the 3D app's own pill).
  for (const v of VIEWS) {
    const title = viewCommandTitle(v.id);
    if (!out.some((c) => c.group === 'View' && c.title === title)) add('View', title, work('View', title), VIEW_WORDS[v.id], null, '');
  }
  if (!out.some((c) => c.group === 'Go to' && c.title === 'Ascites')) add('Go to', 'Ascites', work('Go to', 'Ascites'), 'organ select', null, '');   // (the Go to rows stop at the spleen)
  for (const [title, pane] of Object.entries(TESTS_PANE)) {
    if (paneShown(pane) && !out.some((c) => c.group === 'Tests' && c.title === title)) add('Tests', title, work('Tests', title), `tests pane ${pane}`, null, '');
  }
  // What the menus hold that the list does not: every history, From readings, the Complete Book and the Over time chart (tests/search-everything.test.ts keeps the list whole)
  const openHistory = (id: string) => () => { void import('../histories/HistoryPv.tsx').then((m) => m.openFromMenu(id, false)); };
  for (const h of HISTORIES) add('History', h.name, openHistory(h.id), `histories story course ${h.group} ${h.where} ${h.path}`, null, '');
  add('App', 'From readings', () => { void import('../readings/FromReadings.tsx').then((m) => m.openFromReadings()); }, 'work backward fit readings hvpg doppler patient from measurements', null, '');
  add('App', 'Complete Book: Core 12 talks', () => notes('book-core'), 'book print notes magazine pdf core 12 talks', null, '');
  add('App', 'Complete Book: All talks', () => notes('book'), 'book print notes magazine pdf all talks', null, '');
  add('View', 'Over time', null, 'chart graph timeline record story days history', null, '', 'chart');   // (the Chart's one control: runFeature)
  for (const p of UI.presets) add('Patient', p.label, () => { void loadPatient(p.id); }, `scenario preset ${p.group}`, null, '');
  for (const d of UI.decks) {
    if (!(d.id in PLAYABLE)) continue;
    add('Present', d.short, () => start(d.id), `${d.title} ${d.summary} present presentation deck talk slides`, null, '');
    out[out.length - 1]!.deck = d.id;
  }
  // the clock's jump by any amount ("+3 months"): found by a time, never by words (match.ts parse)
  out.push({ group: 'Time', title: 'Move ahead', kw: '', num: 'days', hint: '', wired: true, time: true, run: (n) => { if (n) jump(n); } });
  // every slide by its title (slides.generated.ts, read when Search opens): Enter opens its talk there
  const at = new Map<string, number>();
  for (const [deck, id, kicker, title] of slides) {
    if (!(deck in PLAYABLE)) continue;
    const n = (at.get(deck) ?? 0) + 1; at.set(deck, n);
    out.push({ group: 'Present', title, kw: norm(`${title} ${kicker}`), num: null, hint: '', wired: true, deck, slide: { deck, id, at: n, kicker }, run: () => start(deck, n, id) });
  }
  return out;
}
