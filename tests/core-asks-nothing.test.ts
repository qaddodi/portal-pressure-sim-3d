// "Nothing asks the person anything they did not start" (the ten-out-of-ten plan, move 4, rule 4; the lesson of the motion prompt, owner 28 Nov: "It's annoying the app keeps asking").
// Four things are pinned for the twelve core talks, in node:
//   1. every place in the app's code that can put a question, a permission prompt, a dialog, a new window or a file chooser in front of the person is on ONE table with the tap that starts it; a new one fails until it is named there;
//   2. a phone that asks before it shares its motion (iOS) is asked NOTHING while the person walks every beat of the twelve talks with their taps, on the settings a new install has; and exactly once, at the switch, when they turn the tilt on;
//   3. a slide's own question (a case card's question, "Your turn") is met only by going Next to it: a jump (the outline, a link, a resume) never lands on it, in any of the twelve;
//   4. the settings a new install starts with, and an older save, never turn a prompting feature on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { caseOf } from '../src/decks/schema.ts';
import { goto, stopsOf, next } from '../src/ui/deck/presenter-machine.ts';
import { installTilt } from '../src/scene/camera/tilt-input.ts';
import { DEFAULTS, parseSettings } from '../src/state/settings.ts';
import { CORE, coreBeats } from './core-walk.ts';

// ---- 1. the table of everything that can ask ----------------------------------------------------------------------------------------------

/** Every call that can raise a prompt, a dialog, a new window, a share sheet or a file chooser, and the person's own tap that starts it. Debug tools (src/debug, src/ui/debug) are the author's, behind their own address flags. */
const ASKS: Record<string, { calls: string[]; tap: string }> = {
  'src/scene/camera/tilt-input.ts': { calls: ['requestPermission'], tap: 'the Gentle tilt switch in Settings (tiltMotion), or the first tap after it was turned on; never on load, never with the switch off' },
  'src/ui/deck/handout.ts': { calls: ['window.open'], tap: 'Print notes of a talk (library.ts opens the tab at the tap and hands it in)' },
  'src/ui/deck/useDeckInput.ts': { calls: ['requestFullscreen'], tap: 'the full-screen key' },
  'src/ui/settings/SettingsSheet.tsx': { calls: ['requestFullscreen', 'navigator.clipboard'], tap: 'the Full screen switch in Settings; the copy icon of the build row' },
  'src/ui/capture/save-files.ts': { calls: ['navigator.share'], tap: 'the Save or Share button of a capture' },
  'src/ui/capture/capture.ts': { calls: ['navigator.share', 'navigator.clipboard'], tap: 'the Share and Copy buttons of a capture' },
  'src/ui/shell/figure-image-dom.ts': { calls: ['navigator.clipboard', '.click()'], tap: 'Save figure and Copy figure' },
  'src/ui/deck/download.ts': { calls: ['.click()'], tap: 'a Download button (a file the person asked for)' },
  'src/ui/deck/DeckDialogs.tsx': { calls: ['.click()'], tap: 'the Choose a file button of Import' },
  'src/ui/menu/UMenu.tsx': { calls: ['.click()'], tap: 'Enter in the menu the person is typing in' },
  'src/ui/shell/Diagnostics.tsx': { calls: ['navigator.clipboard'], tap: 'the Copy all button of the frame breakdown (Settings > Diagnostics)' },
  'src/ui/perf/mount.ts': { calls: ['navigator.clipboard'], tap: 'the Copy button of the frame-time panel (?perf)' },
  'src/ui/shell/AppBoundary.tsx': { calls: ['navigator.clipboard'], tap: 'the Copy details button of the crash note' },
  'src/ui/shell/ErrorNote.tsx': { calls: ['navigator.clipboard'], tap: 'the Copy details button of the error note' },
  'src/ui/shell/send-feedback.ts': { calls: ['navigator.clipboard'], tap: 'Copy full report, offered after the person tapped Send feedback' },
  'src/ui/shell/tutorial-link.ts': { calls: ['window.open'], tap: 'the Tutorial row of Settings › Help (opens the tutorial PDF in a new tab)' },
  'src/ui/talk/library.ts': { calls: ['navigator.clipboard', 'window.open'], tap: 'the Copy link button of a script; Print notes of a talk (the tab opens at the tap, the notes page fills it)' },
};
const CALL = /\b(requestPermission|window\.open|requestFullscreen|navigator\.share|navigator\.clipboard|getUserMedia|geolocation|showModal|showPopover|Notification\.requestPermission)\b|[^\w.](alert|confirm|prompt)\(|\.click\(\)/g;

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = `${dir}/${f}`;
    if (statSync(p).isDirectory()) { if (!['engine', 'debug'].includes(f)) walk(p, out); } else if (/\.(ts|tsx)$/.test(f)) out.push(p);
  }
  return out;
}

test('every call that can ask the person something is named on the table with the tap that starts it; a new one fails until it is', () => {
  const found = new Map<string, Set<string>>();
  for (const file of walk('src')) {
    // (a comment is not a call)
    const code = readFileSync(file, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
    for (const m of code.matchAll(CALL)) {
      const call = (m[1] ?? (m[2] ? `${m[2]}()` : '.click()')).replace(/^\(/, '');
      (found.get(file) ?? found.set(file, new Set()).get(file)!).add(call === 'alert' || call === 'confirm' || call === 'prompt' ? `${call}()` : call);
    }
  }
  const unnamed: string[] = [], stale: string[] = [];
  for (const [file, calls] of found) {
    const row = ASKS[file];
    if (!row) { unnamed.push(`${file}: ${[...calls].join(', ')}`); continue; }
    for (const c of calls) if (!row.calls.includes(c)) unnamed.push(`${file}: ${c}`);
  }
  for (const [file, row] of Object.entries(ASKS)) for (const c of row.calls) if (!found.get(file)?.has(c)) stale.push(`${file}: ${c}`);
  assert.deepEqual(unnamed, [], 'a call that can ask the person something is not on the table (name the tap that starts it, or take the call out)');
  assert.deepEqual(stale, [], 'a row of the table names a call that is no longer there');
  for (const [file, row] of Object.entries(ASKS)) assert.ok(row.tap.length > 10, `${file} names its tap`);
});

// ---- 2. a phone that asks before it shares its motion: walking the twelve talks asks nothing -----------------------------------------------

class Fake {
  private l = new Map<string, Set<(e: never) => void>>();
  addEventListener(t: string, f: (e: never) => void) { (this.l.get(t) ?? this.l.set(t, new Set()).get(t)!).add(f); }
  removeEventListener(t: string, f: (e: never) => void) { this.l.get(t)?.delete(f); }
  fire(t: string, e: object = {}) { for (const f of [...(this.l.get(t) ?? [])]) f({ timeStamp: 0, ...e } as never); }
}
function iosWindow() {
  const win = new Fake() as Fake & Record<string, unknown>, asks: number[] = [];
  win.document = Object.assign(new Fake(), { hidden: false, documentElement: new Fake() });
  win.screen = { orientation: Object.assign(new Fake(), { angle: 0 }) };
  win.performance = { now: () => 0 };
  win.DeviceOrientationEvent = { requestPermission: () => { asks.push(1); return Promise.resolve('granted' as const); } };
  return { win, asks };
}
const rig = { tilt: { set: () => false, reset: () => undefined, source: 'pointer' }, stageSize: { w: 390, h: 844 } } as never;

test('an iPhone with a new install, tapping Next through every beat of the twelve talks, is asked nothing; turning the tilt on asks once, at the switch', async () => {
  const beats = await coreBeats();
  let motion = DEFAULTS.tiltMotion;
  const listeners: ((on: boolean) => void)[] = [];
  const { win, asks } = iosWindow();
  const off = installTilt({
    rig, wake: () => undefined, on: () => true, reduced: () => false, onSwitch: () => () => undefined,
    motion: () => motion, onMotion: (fn) => { listeners.push(fn); return () => undefined; },
  }, win as unknown as Window);
  assert.equal(DEFAULTS.tiltMotion, false, 'a new install starts with the motion question off');
  for (let i = 0; i < beats.length; i++) { win.fire('pointerup', { pointerType: 'touch' }); win.fire('click', { pointerType: 'touch' }); }
  assert.equal(asks.length, 0, `${beats.length} beats walked by touch and the phone was asked ${asks.length} times`);
  // the person turns Gentle tilt on: the question is asked at that tap, once
  motion = true; for (const fn of listeners) fn(true);
  assert.equal(asks.length, 1, 'asked at the switch');
  for (let i = 0; i < 40; i++) { win.fire('pointerup', { pointerType: 'touch' }); win.fire('click', { pointerType: 'touch' }); }
  assert.equal(asks.length, 1, 'and never again while the answer stands');
  off();
});

// ---- 3. a slide's own question is met only by going Next to it ----------------------------------------------------------------------------

test('a case card, a question and a "Your turn" are met only going Next: no jump lands on one, in any of the twelve talks', async () => {
  let cards = 0;
  for (const id of CORE) {
    const stops = stopsOf((await loadBuiltin(id))!);
    stops.forEach((s, i) => {
      if (s.kind !== 'slide' || !caseOf(s.slide)) return;
      cards++;
      const landed = goto(stops, i);   // (the outline, a link, a resume, opening the talk at a slide: no case option)
      if (s.beats > 1) assert.equal(landed.beat > 0, true, `${id}#${i} (${s.slide.id}): a jump lands on the slide itself, not on its question`);
      // going Next from the slide before reaches the card
      if (i > 0) assert.equal(next(stops, { stop: i - 1, beat: stops[i - 1]!.kind === 'slide' ? (stops[i - 1] as { beats: number }).beats - 1 : 0 }).stop, i, `${id}#${i}: Next from the slide before reaches it`);
    });
  }
  assert.ok(cards > 5, `case and question cards walked: ${cards}`);
});

// ---- 4. the settings never turn a prompting feature on --------------------------------------------------------------------------------------

test('a new install and an older save start with the motion question off; only an explicit choice turns it on', () => {
  assert.equal(DEFAULTS.tiltMotion, false);
  for (const saved of [null, '{}', '{"tilt":true}', '{"tiltMotion":"yes"}', '{"tiltMotion":1}', 'not json']) assert.equal(parseSettings(saved).tiltMotion, false, String(saved));
  assert.equal(parseSettings('{"tiltMotion":true}').tiltMotion, true);
});
