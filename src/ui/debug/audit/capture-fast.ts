// ?audit's capture on the snapshot method (docs/snapshot.md): the same zip as the walk (capture-all.ts), the pictures taken through the snapshot host's own prepare, commit and check
// (src/debug/snapshot) on THIS page, in a person's own browser on the real GPU. Per slide the page reaches the state with the figure not drawn and its time run fast, draws the figure once,
// and the screen is drawn into the picture (the capture's drawShot) while the page still vouches for that state; the check after it refuses a picture the page moved under. The pure parts
// (the plan, the loop, the log) are capture-fast-plan.ts; this file is the page's side. Not taken here, by name in the README: a slide's choice pictures and its second view on a phone
// (use `&fast=0` for the walk that takes them), the title and check stops, and a slide whose figure or instrument is a moving trace (the tool refuses them: no still of one is true).
import { builtinDecks } from '../../../decks/registry.ts';
import { loadAllDecks } from '../page/live.ts';
import { stopsOf } from '../../deck/presenter-machine.ts';
import { useUi } from '../../ui-store.ts';
import { useSettings } from '../../../state/settings.ts';
import { talkOn } from '../../../state/deck.ts';
import { leaveTalk } from '../../shell/talk.ts';
import { clock } from '../../../clock/frame.ts';
import { LOOK_IDS } from '../../../looks/looks.ts';
import { feedbackBuild, commitOf } from '../../../boot/release.ts';
import { zipBlob, type ZipFile } from '../../capture/zip.ts';
import { countWords, slug, stampTime } from '../../capture/capture-model.ts';
import { drawShot, type Shot } from './capture-shot.ts';
import { cardBoxes } from './card-boxes.ts';
import { sheet, bytesOf, pad2, RELEASED } from './capture-settle.ts';
import { deckFolder, pickWords } from './capture-pick.ts';
import { planFast, runFast, timingCsv, timingSummary, FastUnavailable, type FastDeck, type FastRow } from './capture-fast-plan.ts';
import type { AllUi, AllResult } from './capture-all.ts';

/** The page's own first figure draw is waited for this long (real ms) before the snapshot host is called unavailable (no GPU: the layout-only page never draws). */
const READY_MS = 60000;

/** Every slide of every talk (or the picked ones), on the snapshot method. Throws FastUnavailable before taking anything when the page cannot run the host. */
export async function captureFastDecks(ui: AllUi): Promise<AllResult> {
  const at = new Date(), enc = new TextEncoder(), notes: string[] = [], files: ZipFile[] = [], collages: { name: string; blob: Blob }[] = [], encoding: Promise<void>[] = [];
  const t0 = clock.nowReal();
  const { failed } = ui.only && builtinDecks().some((d) => d.id === ui.only) ? { failed: [] as string[] } : await loadAllDecks();
  if (failed.length) notes.push(`these talks would not load, so they are not captured: ${failed.join(', ')}`);
  const everyId = builtinDecks().map((d) => d.id);
  const decks = builtinDecks().filter((d) => (!ui.only || d.id === ui.only) && (!ui.decks || ui.decks.has(d.id)));
  const build = feedbackBuild(import.meta.env.VITE_RELEASE, import.meta.env.VITE_BUILD, import.meta.env.VITE_CHANNEL);
  const pick = ui.pick && ui.pick.size ? ui.pick : null;
  const plan: FastDeck[] = decks.map((d) => ({
    id: d.id, title: d.title,
    stops: stopsOf(d).map((s) => (s.kind === 'slide' ? { kind: 'slide' as const, slideId: s.slide.id, title: s.slide.title, beats: s.beats } : { kind: s.kind, title: s.kind, beats: 1 })),
  }));
  const items = planFast(plan, pick, (id) => deckFolder(everyId, id));
  if (!items.length) notes.push('no slide to take: the request named none that these talks have');

  // the snapshot host of this page (a page that cannot draw the figure has none: the caller falls back to the walk)
  const [{ createSnapshotApi }, { SPEED }] = await Promise.all([import('../../../debug/snapshot/mount.ts'), import('../../../debug/snapshot/host-lib.ts')]);
  const api = createSnapshotApi();
  const up = await Promise.race([api.ready.then(() => true), new Promise<boolean>((ok) => { clock.afterReal(() => ok(false), READY_MS, 'capture-fast-ready'); })]);
  if (!up) throw new FastUnavailable(`the figure had not drawn after ${READY_MS / 1000} s, so the snapshot host could not start`);
  if (items.length) await api.warm?.([...new Set(items.map((i) => i.deck))], items[0]!.deck);

  const look = (LOOK_IDS as readonly string[]).includes(useSettings.getState().look) ? useSettings.getState().look : 'light';
  const flushed = new Set<string>();
  const flush = async (): Promise<void> => {
    await Promise.all(encoding);
    const fresh = files.filter((f) => !flushed.has(f.name));
    for (const f of fresh) flushed.add(f.name);
    if (fresh.length) await ui.partial?.(fresh);
    if (ui.release) for (const f of fresh) f.data = RELEASED;
  };
  const rows: FastRow[] = [], decksSeen = new Set<string>(), slidesSeen = new Set<string>();
  let stopped = false, shape = { w: 0, h: 0 }, done = 0;
  try {
    for (const d of plan) {
      const mine = items.filter((i) => i.deck === d.id);
      if (!mine.length) continue;
      if (ui.stop()) { stopped = true; break; }
      const thumbs: { n: string; title: string; img: HTMLCanvasElement }[] = [];
      const res = await runFast<Shot>(mine, {
        api, look, now: () => clock.nowReal(), stop: ui.stop, status: ui.status, progress: (n) => { ui.progress(done + n, items.length); },
        shoot: () => drawShot({ ratio: Math.min(devicePixelRatio, 2), thumb: true }),
        taken: (it, shot, ticket, row) => {
          shape = shot.shape;
          for (const m of shot.missing) {
            const note = `${it.deckTitle} ${it.n}: a picture of the page did not load and is missing from the pictures: ${m}`;
            if (!notes.includes(note)) notes.push(note);
          }
          const meta = enc.encode(JSON.stringify({
            deck: it.deck, deckTitle: it.deckTitle, stop: it.stop + 1, step: pick ? 1 : it.beat + 1, of: plan.find((p) => p.id === it.deck)!.stops.length, beat: it.beat + 1, beats: it.beats,
            page: useUi.getState().page, title: it.title, cards: cardBoxes(document), ...shot.record,
            snapshot: {
              ticket: { id: ticket.id, revision: ticket.revision, draw: ticket.draw, slide: ticket.slide },
              ms: { total: row.totalMs, prepare: row.prepareMs, draw: row.drawMs, verify: row.verifyMs, phases: row.phases }, figureDraws: row.draws,
            },
          }, null, 1));
          encoding.push(shot.encoded.then((data) => { if (data) files.push({ name: `${it.base}.jpg`, data }); }));
          files.push({ name: `${it.base}.json`, data: meta });
          thumbs.push({ n: it.n, title: it.title, img: shot.thumb });
          slidesSeen.add(`${it.deck}/${it.stop}`);
        },
      });
      rows.push(...res.rows); done += mine.length;
      for (const r of res.rows) {
        if (r.status === 'skipped') notes.push(`${d.title} ${r.stop + 1}.${r.beat + 1}: not taken (${r.code}): ${r.note}`);
        else if (r.status === 'failed') notes.push(`${d.title} ${r.stop + 1}.${r.beat + 1}: CAPTURE FAILED (${r.code}): ${r.note}; retake it`);
      }
      if (thumbs.length) {
        const png = await sheet(d.title, thumbs, shape), dir = deckFolder(everyId, d.id);
        if (png) { const name = `${dir}-contact-sheet.png`; collages.push({ name, blob: png }); files.push({ name, data: await bytesOf(png) }); }
        decksSeen.add(d.id);
      }
      await flush();
      if (res.stopped) { stopped = true; break; }
    }
  } finally {
    clock.setDrawing(true);
    if (ui.restore !== undefined && talkOn()) useUi.getState().go(ui.restore); else if (talkOn()) leaveTalk();
  }
  await Promise.all(encoding);
  const secs = Math.round((clock.nowReal() - t0) / 100) / 10, sum = timingSummary(rows);
  files.push({ name: 'timing.csv', data: enc.encode(timingCsv(rows)) });
  files.push({ name: 'README.txt', data: enc.encode([
    'Portal pressure simulator: slides taken on the snapshot method',
    ...(ui.about ? [ui.about] : []), `Build: ${build}`, `Made: ${stampTime(at)} on ${innerWidth}x${innerHeight} at ${devicePixelRatio}x; the pictures are ${shape.w}x${shape.h} px`,
    countWords(files.filter((f) => f.name.endsWith('.jpg')).length, slidesSeen.size, decksSeen.size) + `${stopped ? ' (stopped early)' : ''}${pick ? ` (picked slides: ${pickWords([...pick])})` : ''}`,
    `Took ${secs} s (real time, the page's own clock run ${SPEED} times faster): ${sum.taken} taken, ${sum.skipped} not taken (a moving figure), ${sum.failed} failed.`,
    `Per picture, real ms: median ${sum.medianMs}, 90th percentile ${sum.p90Ms}; on average ${sum.meanPrepareMs} reaching the slide`,
    `and drawing the figure once, ${sum.meanDrawMs} drawing the screen into the picture.`,
    'timing.csv has one line a picture: how it ended, the total, and the ms of each phase (reset, model, ui, settle, commit, quiet) and the figure draws it cost.',
    '',
    'Each talk has a folder: one JPEG per beat of each slide (a picked slide: its last beat, the state a person is left on) and a JSON beside it',
    '(what the page vouched for, the link that reopens it, the patient, the look, the lens and the view).',
    'Each picture was checked after it was drawn: the figure had not drawn again and nothing had moved since the page said it was still.',
    'A picture that failed the check was taken again; one that still failed is named below, with no picture.',
    'Not taken in this method (use ?audit with &fast=0 for the walk that takes them): the pictures of a slide\'s choices (tabs, toggles, options),',
    'the second view of a slide on a phone (teaching and instrument), the title and check stops, and slides whose instrument or figure moves',
    '(a trace, a time-lapse, a ring that pulses): no still of one is a true picture.',
    'The contact sheets (one PNG per talk) sit at the top.', ...notes,
  ].join('\n')) });
  const left = ui.release ? files.filter((f) => !flushed.has(f.name)) : files;
  const stamp = `${at.getFullYear()}${pad2(at.getMonth() + 1)}${pad2(at.getDate())}-${pad2(at.getHours())}${pad2(at.getMinutes())}${pad2(at.getSeconds())}`;
  const commit = commitOf(import.meta.env.VITE_BUILD) || 'local';
  return {
    files: left, secs, perSlide: { waitMs: sum.meanPrepareMs, drawMs: sum.meanDrawMs }, speed: SPEED, zip: ui.release ? new Blob([]) : zipBlob(files, at),
    zipName: `portal-pressure-${ui.only ? slug(ui.only) : 'all-decks'}-${commit}-${stamp}.zip`, collages, shots: sum.taken, decks: decksSeen.size, stopped, notes,
  };
}
