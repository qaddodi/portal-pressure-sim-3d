// The snapshot host's steps for a slide of a talk (docs/snapshot.md): the talk is opened the way a link opens it, or walked to by the presenter's own Next and Back, and the picture is
// taken only once the slide's cards are up, the cover is gone and the figure has reached the slide. Every wait ends on what the app reports. A slide whose instrument is a moving trace
// (a Doppler, the vital signs, a scope) or whose figure plays days is refused by name: no still of it is true.
import { pendingWord, inconsistentReads, questionDisagrees } from './readiness.ts';
import { renderedWords } from './rendered-words.ts';
import { clock } from '../../clock/frame.ts';
import { useUi } from '../../ui/ui-store.ts';
import { useEngine } from '../../engine/store.ts';
import { useStates } from '../../decks/hp/calc.ts';
import { talkId, talkOn } from '../../state/deck.ts';
import { startTalk, leaveTalk } from '../../ui/shell/talk.ts';
import { loadBuiltin } from '../../decks/registry.ts';
import { stopsOf } from '../../ui/deck/presenter-machine.ts';
import { sleep, deckKit } from '../../ui/debug/audit/capture-settle.ts';
import { needsBackJump } from '../../ui/debug/audit/capture-jump.ts';
import { pausedForSure, stillNow, untilReal, cardsTurn, note, sleepReal, lap, deadlineNow, deadlineRanOut } from './host-lib.ts';
import { progressOf } from './deadline.ts';
import { depFacts } from './host-deps.ts';
import { pinModel, pinStale, savedState, modelMoves } from './host-pin.ts';
import { keepsModel, modelWaitsStill, type HeldSlide } from './held-slide.ts';
import { live } from '../../engine/index.ts';
import { walkToStep, checkStepReached, runOutGraph } from './host-proc.ts';
import { applyPos } from './static/apply.ts';
import { tagged, tracePos, guardPos, staleWrites } from './pos-trace.ts';
import { staticApplyOn } from './static/apply-pos.ts';
import { MOVING_TOOLS, edgeStopOf } from './targets.ts';
import { gateNow } from '../../ui/cards/arrival-timing.ts';
import { bakedResultsById } from '../../ui/charts/baked/store.ts';
import { lapseViewNow, setLapseView, showLapseView } from '../../decks/hp/lapse-view.ts';
import { useLapse } from '../../decks/hp/lapse.ts';
import { SnapshotError, type SlideTarget, type Ticket } from './types.ts';
import type { Req } from './coordinator.ts';
import type { Deck, Slide } from '../../decks/schema.ts';


const talkUp = (deck: string): boolean => talkId() === deck && useUi.getState().stops.length > 0 && !!document.querySelector('.dk-card[data-phase="in"]');

/** The talk and the slide the target names, or a SnapshotError naming what is missing. */
export async function findSlide(t: SlideTarget): Promise<{ deck: Deck; slide: Slide | null; stop: number; beats: number }> {
  const deck = await loadBuiltin(t.deck);
  if (!deck) throw new SnapshotError('unknown-deck', 'target', `no talk called ${t.deck}`);
  const stops = stopsOf(deck);
  // (the talk's first and last stops are no slide: a title and a check, one beat each, the same stops the audit's walk takes)
  if (t.edge) {
    const at = edgeStopOf(stops, t.edge);
    if (at < 0) throw new SnapshotError('unknown-slide', 'target', `the talk ${t.deck} has no ${t.edge} stop`);
    return { deck, slide: null, stop: at, beats: 1 };
  }
  const stop = stops.findIndex((s) => s.kind === 'slide' && s.slide.id === t.slide);
  const s = stops[stop];
  if (!s || s.kind !== 'slide') throw new SnapshotError('unknown-slide', 'target', `the talk ${t.deck} has no slide called ${t.slide}`);
  if (typeof t.beat === 'number' && t.beat >= s.beats) throw new SnapshotError('bad-beat', 'target', `the slide ${t.slide} has ${s.beats} beat(s); beat ${t.beat} is past its last`);
  return { deck, slide: s.slide, stop, beats: s.beats };
}

/** What a slide has that moves by itself: a moving instrument ('doppler trace'), or days its figure plays ('time-lapse'); '' for a still slide. */
export async function movingOf(t: SlideTarget): Promise<string> {
  const { slide } = await findSlide(t);
  if (!slide) return '';
  const kind = slide.tool?.kind;
  if (kind && MOVING_TOOLS.includes(kind)) return `${kind} trace`;
  if (slide.lapse?.plays) return 'time-lapse';
  return '';
}

/** Refuses what cannot be a still. A time-lapse is taken at one of its two rests (`lapse: 'start' | 'end'`, decks/hp/lapse-view.ts: no day is played), so only one asked for without
 *  it is refused. A moving instrument is refused unless `moving` allows it (the audit's capture, where the model is paused, the instruments draw from the engine's kept record and the page's
 *  time is frozen for the picture: host.ts `freezeForPicture`). */
export async function acceptSlide(t: SlideTarget, moving = false): Promise<void> {
  const { slide } = await findSlide(t);
  if (!slide) return;
  const kind = slide.tool?.kind;
  if (!moving && kind && MOVING_TOOLS.includes(kind)) {
    throw new SnapshotError('unsupported-moving', 'target', `the slide ${t.slide} carries a moving ${kind} trace; no still of it is a true picture (no fixed fixture is defined)`);
  }
  if (slide.lapse?.plays && !t.lapse) {
    throw new SnapshotError('unsupported-moving', 'target', `the slide ${t.slide} plays a time-lapse on the figure: ask for its start or its end (lapse), not one moment of its run`);
  }
  if (t.lapse && !slide.lapse?.plays) throw new SnapshotError('bad-lapse', 'target', `the slide ${t.slide} plays no time-lapse, so it has no start or end of one`);
}

/** The slide's own words and numbers as the cards print them now, one string (the shot's record keeps it, the hidden-answer check reads it). */
const cardsText = (): string => [...document.querySelectorAll<HTMLElement>('.dk-card[data-card]:not([data-phase="out"])')]
  .map((e) => `[${e.getAttribute('data-card')}] ${renderedWords(e)}`).join(' | ');

// (looked at every frame or every few real ms until nothing arrives, at the request's fast page time: stillPage's fixed 60 ms, 15 ms and 30 ms pauses before 12 Dec)
const still = (r: Req) => (): Promise<string> => stillNow(r, { ...deckKit, stop: () => !r.live() });

/** What the last finished model step left (held-slide.ts): the next picture of the same slide leaves the model where the pin put it. Null after a step that did not finish. */
let held: HeldSlide | null = null;

/** Opens the talk at the slide (or goes to it when the talk is open), then presses to the beat. */
export async function modelSlide(t: SlideTarget, r: Req): Promise<void> {
  let tl = clock.nowReal();
  const { deck, stop, beats } = await findSlide(t);
  tl = lap('model.find', tl);
  const wantBeat = t.beat === 'rest' ? null : t.beat;
  tracePos(note);
  // (a time-lapse slide is shown at its start or its end whenever the page moves to it, so its days never begin; put back to the app's own when the request ends)
  setLapseView(t.lapse ?? null);
  r.onEnd(() => setLapseView(null));
  note(`request ${r.revision}: ${t.deck}/${t.slide} = stop ${stop}, beat ${wantBeat ?? 'rest'}`);
  // (a second picture of the slide the page stands on, in the static method: the model is where the last pin put it, so it is checked, not put back and waited for again; the settle step
  //  that follows does the still check once. held-slide.ts says why and when)
  const key = `${t.deck}/${t.slide}/${t.beat}/${t.lapse ?? ''}`;
  const frame = live.frame ? { running: live.frame.running, t: live.frame.t } : null;
  const atSlide = talkOn() && talkId() === deck.id && useUi.getState().pos.stop === stop && (wantBeat === null || useUi.getState().pos.beat === wantBeat);
  // (a time-lapse slide at its rest: asked to show it where the page stands, which does nothing when it already does;
  //  when it does something it moves the model, and the pin check puts the model back)
  const lapseHere = !!t.lapse && staticApplyOn() && atSlide && showLapseView(t.lapse) === t.lapse;
  const whyNot = staticApplyOn() ? keepsModel(held, {
    key, atSlide, moves: modelMoves(), stale: pinStale(), snap: savedState(), frame, walks: typeof t.step === 'number' || (!!t.lapse && !lapseHere),
  }) : 'not the static method';
  held = null;
  if (!whyNot) {
    note('model moment: the same slide as the last picture, nothing has moved the model since its pin: kept as it stands');
    guardPos(r);
    held = { key, moves: modelMoves(), snap: savedState() };
    const at = useUi.getState().pos;
    note(`ack: request ${r.revision} holds ${t.deck} stop ${at.stop} beat ${at.beat} (asked ${stop}/${wantBeat ?? 'rest'}), ${staleWrites()} stale writes undone so far`);
    return;
  }
  if (!talkOn() || talkId() !== deck.id) {
    if (talkOn()) { leaveTalk(); await sleep(300); }
    // (a link's way in: the talk opens at the slide itself, with its first beat as a person meets it)
    if (!startTalk(deck.id, 0, t.edge ? null : t.slide)) throw new SnapshotError('load-refused', 'model', `the talk ${t.slide} would not open`);
    // (the log says when the talk's first card is in and when the start's cover is gone: what the open waited on)
    // (and what holds the cards while they wait, each time it changes, and whether a give-up let them in: cards/arrival-gate.ts; iPhone captures 05980cbe had 8 s here with nothing said)
    const openedAt = clock.nowReal();
    let cardAt = false, coverAt = false, waitAt = false, numbersSaid = false, heldWas = '', numbersAt = 0;
    await untilReal(r, () => {
      const card = talkId() === deck.id && !!document.querySelector('.dk-card[data-phase="in"]'), cover = document.documentElement.classList.contains('pz-covered');
      // (what a card that is not in yet is waiting on, once each: its own gate (a height, fonts, its content) was 8 s on a phone for one talk's first card, 12 Dec)
      if (!card && !waitAt && document.querySelector('.dk-card[data-phase="wait"]')) { waitAt = true; note(`talk: a card is waiting (fonts ${document.fonts?.status ?? 'n/a'})`); }
      const g0 = gateNow(), gate = g0 && g0.at >= openedAt ? g0 : null;   // (not a gate the last talk left)
      if (!card && gate && gate.held !== heldWas) {
        heldWas = gate.held;
        note(`talk: cards held by ${gate.held} (fonts ${document.fonts?.status ?? 'n/a'})`);
        // (a branch build bakes a deck's states only while its budget lasts and leaves the rest to the next build, bake-budget.mjs;
        //  an unbaked deck's states are worked out on this device: 8 s and more on a phone for one slide, 13 Dec captures of 05980cbe, charts_left 40)
        if (gate.held.includes('numbers') && !numbersSaid) {
          numbersSaid = true; numbersAt = clock.nowReal();
          const how = bakedResultsById(deck.id) ? 'baked' : 'NOT baked in this build, so its states are worked out live on this device (build-info charts_left; main bakes every deck)';
          note(`talk: ${deck.id} is ${how}`);
        }
      }
      if (card && !cardAt) {
        cardAt = true; note(gate?.net ? `talk: a card is in, let in by a give-up past ${gate.net}` : 'talk: a card is in');
        // (the time the first card was held for the deck's numbers is the picture's wait on them: charged to its one deadline, so the waits after it do not begin their patience afresh, deadline.ts)
        if (numbersAt) {
          const f = depFacts(), behind = f && f.slides && f.statesIn < f.slides ? ", behind the deck's states (the second engine's chain)" : '';
          deadlineNow().charge('data', `the talk's first card, held for the deck's numbers${behind}`, clock.nowReal() - numbersAt, progressOf(f));
        }
      }
      if (!cover && !coverAt) { coverAt = true; note('talk: the start cover is gone'); }
      return talkUp(deck.id) && !cover;
    }, 90000);
    if (!r.live()) return;
    if (!talkUp(deck.id)) throw new SnapshotError('talk-not-up', 'model', `the talk ${deck.id} showed no card in 90 s`);
    note('talk up');
    tl = lap('model.open', tl);
  }
  const ui = useUi.getState;
  // (the static method's direct apply, off unless asked for: the pointer is set to the stop and beat in one step; when it cannot be, or the page is not there yet, the walk below goes on as ever)
  // (the model's moment is put back while the page renders the slide, not after: the page's own state for the slide is sent in the step of the write, and the worker's answer and the frame
  //  that shows it come meanwhile; 22 to 46 ms a slide on the phone, 12 Dec, ran after the render. A state sent later than the write is put back again below, as ever)
  let early: Promise<string> | null = null;
  if (staticApplyOn()) {
    const was = savedState();
    const ok = await applyPos(stop, wantBeat, r, () => { if (savedState() !== was) { early = pinModel(r); early.catch(() => undefined); } });
    if (r.live()) note(ok ? 'direct apply: the stop and beat set in one step' : 'static apply could not reach the slide: walking to it');
    tl = lap('model.apply', tl);
  }
  // a slide that opens on its case or question card is met there by a jump forward, on the slide itself by a jump back
  if (ui().pos.stop !== stop) {
    const stops = ui().stops.length;
    if (wantBeat === 0 && stop > 0 && !t.edge) tagged('walk go', () => ui().go(stop - 1));
    else if (needsBackJump(ui().pos.stop, stop, stops)) tagged('walk go', () => ui().go(stops - 1));
    // (the press has reached the page once the cards change: 100 ms of page time before 12 Dec)
    const turned = cardsTurn(r);
    tagged('walk go', () => ui().go(stop));
    await turned;
  } else if (wantBeat === 0 && ui().pos.beat !== 0 && stop > 0 && !t.edge) {
    const turned = cardsTurn(r);
    tagged('walk go', () => ui().go(stop - 1)); await sleep(16); tagged('walk go', () => ui().go(stop));
    await turned;
  }
  if (!r.live()) return;
  tl = lap('model.walk', tl);
  note('at the slide');
  await land(r, early);
  tl = clock.nowReal();
  // (the pointer put back when something moved it off the slide while the page settled: a stale write is named in the log by pos-trace.ts; the slide is set again and landed, twice at most)
  for (let fix = 0; fix < 2 && r.live() && ui().pos.stop !== stop; fix++) {
    note(`the talk stands at stop ${ui().pos.stop}, not ${stop}: set again (${fix + 1})`);
    await applyPos(stop, wantBeat, r);
    if (ui().pos.stop !== stop) tagged('walk go', () => ui().go(stop));
    await land(r);
  }
  // the beats: Next and Back as a person presses them, each waited for
  const toBeat = async (): Promise<void> => {
    for (let n = 0; n < 40 && r.live() && wantBeat !== null && ui().pos.stop === stop && ui().pos.beat !== wantBeat; n++) {
      const turned = cardsTurn(r);
      const moved = tagged('walk move', () => ui().move(ui().pos.beat < wantBeat ? 'next' : 'back'));
      if (!moved) break;
      await turned;
      await land(r);
    }
  };
  await toBeat();
  tl = lap('model.beats', tl);
  // the procedure's step (a picture at the end of step k): the talk's own Next, pressed from the slide as it opens until the figure stands on step k's stop and nothing moves. A slide that stands past
  // the step (a retake after one that went on) is left and landed again, before its procedure.
  if (typeof t.step === 'number' && wantBeat !== null && r.live()) {
    const slideKey = `${t.deck}/${t.slide}`;
    for (let again = 0; again < 3 && r.live(); again++) {
      if ((await walkToStep(t.step, stop, wantBeat, slideKey, r)) === 'arrived') { await runOutGraph(r); break; }
      const turned = cardsTurn(r);
      tagged('walk go', () => ui().go(stop - 1));
      await turned;
      const back = cardsTurn(r);
      tagged('walk go', () => ui().go(stop));
      await back;
      await land(r);
      await toBeat();
      if (again === 2) throw new SnapshotError('step-restart', 'model', `the slide would not stand before step ${t.step + 1} after three tries`);
    }
    // (the model's state the procedure left, put back and the page waited for until nothing arrives: the figure stands at the stop, so only the cards, charts and names remain)
    if (r.live()) await land(r);
    tl = lap('model.step', tl);
  }
  // (the slide's time-lapse at the rest asked for, when the page arrived at the other or has not shown it yet: the figure and the counter put on it, the page landed again)
  if (t.lapse && r.live()) {
    // (the page that arrived at the rest asked for (setLapseView, above) shows it already: nothing moved the model, so it stands pinned and is not put back and waited for a second time)
    const moves0 = modelMoves();
    await untilReal(r, () => showLapseView(t.lapse!) === t.lapse, 30000);
    if (!r.live()) return;
    if (showLapseView(t.lapse) !== t.lapse) throw new SnapshotError('model-not-ready', 'model', `the slide ${t.slide} would not show its time-lapse ${t.lapse}: its states are not in`);
    const moved = modelMoves() !== moves0 || pinStale();
    note(`time-lapse: ${t.lapse}${moved ? '' : ' (shown on arrival: the model is not put back again)'}`);
    if (moved) await land(r);
  }
  if (!r.live()) return;
  const p = ui().pos;
  if (p.stop !== stop) throw new SnapshotError('wrong-slide', 'model', `asked for ${t.deck}/${t.slide} (stop ${stop}), the talk stands at stop ${p.stop}`);
  if (wantBeat !== null && p.beat !== wantBeat) throw new SnapshotError('wrong-beat', 'model', `asked for beat ${wantBeat} of ${beats}, the slide stands at beat ${p.beat}`);
  // (the model's moment: the slide's saved state put back exactly, paused, so a slide taken twice is of the same moment, host-pin.ts. Put back at once (land): the eased change to it (a
  //  morph, 1 to 2.5 s of the engine's own time) is not waited for, the state it ends on is restored. With nothing saved, a procedure's change or a morph is waited for to its end.)
  // (a beat that eased to a state of its own after the last pin: put back again)
  if (pinStale()) { const again = await pinModel(r); if (!r.live()) return; if (!again) await pausedForSure(r, 60000); note('pinned again'); }
  lap('model.repin', tl);
  // (from here to the end of the request the pointer is held: a write that is not the host's own is undone and logged)
  guardPos(r);
  held = { key, moves: modelMoves(), snap: savedState() };
  note(`ack: request ${r.revision} holds ${t.deck} stop ${ui().pos.stop} beat ${ui().pos.beat} (asked ${stop}/${wantBeat ?? 'rest'}), ${staleWrites()} stale writes undone so far`);
}

/** The slide (or beat) comes to rest: the model put on the slide's saved state and paused FIRST, then the page waited for until nothing arrives. The cards print the live model's
 *  readings, so with the model still running they never stop changing: the 12 Dec run of circ-ladder waited the still check's whole 12 s cap for that, pin after. */
async function land(r: Req, early: Promise<string> | null = null): Promise<void> {
  // (a pin is itself the pause, confirmed: the worker's answer after the restore and run:false, then a frame of that moment with running false. Only with nothing to pin is the pause
  //  asked and waited for again: a second round trip and frame, 0.25 s, 12 Dec. The pin the direct apply started while the page rendered is the one waited for here)
  let tl = clock.nowReal();
  const pinned = await (early ?? pinModel(r));
  if (!r.live()) return;
  if (!pinned) await pausedForSure(r, 60000);
  note('pinned and paused');
  tl = lap('model.pin', tl);
  if (!r.live()) return;
  // (the static apply: the settle step that always follows runs this same still check, held-slide.ts `modelWaitsStill`)
  if (!modelWaitsStill(staticApplyOn())) { note('pinned: the settle step checks the page is still'); return; }
  const why = await still(r)();
  lap('model.still', tl);
  note(why ? `not still after the cap: ${why}` : 'still');
  // (the picture's one deadline ran out on data that has not come: the picture is failed here, with what it was waiting on named, not walked on through the settle step to wait again, deadline.ts)
  if (r.live() && deadlineRanOut(why)) throw new SnapshotError('deadline', 'model', deadlineNow().report());
}

/** The slide's record once the page is still: the talk, the id the page resolved, where it stands, what the cards print. Throws when the page is not there, or a held-back word shows. */
export async function finishSlide(t: SlideTarget, r: Req): Promise<NonNullable<Ticket['slide']>> {
  const { stop, slide } = await findSlide(t);
  const p = useUi.getState().pos;
  if (talkId() !== t.deck) throw new SnapshotError('wrong-slide', 'commit', `the page is on talk ${talkId() ?? 'none'}, not ${t.deck}`);
  if (p.stop !== stop) throw new SnapshotError('wrong-slide', 'commit', `the page is on stop ${p.stop}, not ${stop} (${t.slide})`);
  if (t.beat !== 'rest' && p.beat !== t.beat) throw new SnapshotError('wrong-beat', 'commit', `the page is on beat ${p.beat}, not ${t.beat}`);
  if (!document.querySelector('.dk-card[data-card][data-phase="in"]')) throw new SnapshotError('no-cards', 'commit', 'no card of the slide is up');
  if (document.querySelector('.dk-card[data-phase="out"], .dk-plate[data-phase="out"]')) throw new SnapshotError('card-leaving', 'commit', 'a card is still leaving');
  if (document.documentElement.classList.contains('pz-covered') || document.querySelector('.pz-cover.on')) {
    throw new SnapshotError('cover-up', 'commit', 'the "Preparing the slides" cover is still up');
  }
  if (document.querySelector('.sh-waitcue')) throw new SnapshotError('not-still', 'commit', 'a "Preparing…" cue is still up');
  // fonts: nothing may be drawn in a stand-in (a late face is waited for, at most 3 s; the ticket's layout key then holds the words as they are set)
  if (document.fonts && document.fonts.status === 'loading') await Promise.race([document.fonts.ready, sleepReal(3000)]);
  if (document.fonts && document.fonts.status === 'loading') throw new SnapshotError('fonts-loading', 'commit', 'fonts are still loading');
  const cards = cardsText(), text = `${cards} ${[...document.querySelectorAll<HTMLElement>('.lb-layer')].map((e) => e.innerText).join(' ')}`.toLowerCase();
  // (a card still saying it is working its numbers out is a slide that is not ready, whatever the page thinks it is waiting for)
  const pending = pendingWord(cards);
  if (pending) throw new SnapshotError('data-pending', 'commit', `a card still says "${pending}": the slide's numbers have not come`);
  // (one patient, one value: the words and the ladder printing different numbers for the same gradient is a slide that is not in step, whatever the page thinks it is waiting for)
  // (a reading the words take from ANOTHER slide's state, `{ppg@parallel}`, is the comparison they draw, not this slide's patient)
  const elsewhere: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(useUi.getState().readings)) {
    const m = /^(hvpg|ppg|eus)@/.exec(k);
    if (m && typeof v === 'number') (elsewhere[m[1] === 'eus' ? 'EUS-PPG' : m[1]!.toUpperCase()] ??= []).push(v);
  }
  // (a time-lapse's day-0 picture stands under words that tell its end, so the two are meant to differ)
  const apart = lapseViewNow() === 'start' ? [] : inconsistentReads(cards, elsewhere);
  if (apart.length) {
    // (where each number the words print could have come from: the card's readings, the live model's, the slide's own state in the talk's list)
    const u = useUi.getState(), res = useStates.getState().results[t.deck], got = { cards: u.readings.hvpg, live: useEngine.getState().hvpg, own: res?.[stop - 1]?.fp?.hvpg, states: res?.length ?? 0 };
    // (a time-lapse slide's tiles stand at day 0 until its days are done: the counter's own state and the rest asked for are named, so a days-done picture read at day 0 says so)
    const lp = useLapse.getState(), days = `the days counter ${lp.key || 'none'} at ${lp.d} of ${lp.n}${lp.done ? ', done' : ', not done'}, rest asked ${lapseViewNow() ?? 'none'}`;
    const where = `HVPG at the card ${got.cards}, in the live model ${got.live}, in the slide's own state ${got.own} of ${got.states} states, ${days}`;
    throw new SnapshotError('inconsistent', 'commit', `the slide prints two values for one patient: ${apart.join('; ')} (${where})`);
  }
  // (the question card and the answer card are one patient: the question's gradient and time against the slide's own state and words, at whichever beat the picture is of)
  const asked = (slide?.question ?? slide?.caseQ) as string | undefined, ownFp = useStates.getState().results[t.deck]?.[stop - 1]?.fp as Record<string, number | null> | undefined;
  const askedApart = slide && asked ? questionDisagrees(asked, ownFp, `${slide.title} ${slide.line ?? ''}`) : [];
  if (askedApart.length) throw new SnapshotError('inconsistent', 'commit', `the question and the slide are not one patient: ${askedApart.join('; ')}`);
  for (const h of t.hides) if (text.includes(h.toLowerCase())) throw new SnapshotError('answer-visible', 'commit', `the held-back words "${h}" are on the screen`);
  void r; void clock; void slide;
  if (typeof t.step === 'number') checkStepReached(t.step);
  return { deck: t.deck, slide: slide ? slide.id : t.slide, stop, beat: p.beat, cards, ...(typeof t.step === 'number' ? { step: t.step } : {}) };
}
