// "AI Review" and "AI Changes": the two packs made from a finished capture (review-model.ts says what a record is). Made once, in the background, as soon as the run is offered, from the files
// the run kept (the state file and picture of each slide, the findings, the timing), so the capture itself is no slower. A pack is a list of names and a reader, not a Blob: the delivery
// zips it one file at a time (capture-deliver.ts), as it does the brief. Pure over `ImageTool` (review-image.ts decodes in the browser) and `BaselineBackend` (review-baseline.ts).
import { findingPlaces, flaggedPictures } from './capture-issues.ts';
import {
  STATE_FILE, DEVICE, recOf, jpegSize, bytesSig, duplicateGroups, compareRuns, sampleSize, pickSample, flagsOf, baseRowOf, problemsOf,
  type Rec, type Pic, type StateFile, type BaseRow, type Diff, type Problem,
} from './review-model.ts';
import { readBaseline, saveBaseline, type BaselineBackend } from './review-baseline.ts';

export interface Thumb { bytes: Uint8Array; type: string; sig: Uint8Array }
/** The page's decoder: a picture's bytes to a small preview and its signature (review-image.ts). Null for a picture it cannot read. */
export interface ImageTool { thumb(jpg: Uint8Array, size: { w: number; h: number } | null): Promise<Thumb | null> }

/** A pack: the names in it, and each one's bytes on request. */
export interface Pack { names: string[]; read(name: string): Promise<Uint8Array | null> }

/** Full-size pictures that go with a pack: the ones that are flagged, worst first, and no more than this (the rest are named in the pack and kept in the full export). */
export const EVIDENCE_MAX = 150;

export interface MakeIn {
  /** the run's file names and a reader of them (a Session's `names()` and `read`) */
  names: readonly string[];
  read(name: string): Promise<Uint8Array | null>;
  tool: ImageTool;
  /** the baseline store, or null where the browser gives none */
  baseline: BaselineBackend | null;
  /** the run's own id: a run that is already the baseline is not compared with itself */
  runId: string;
  /** a stopped run, a picked set of slides or a run recovered later took only part: it replaces what it took in the baseline and reports no removed slide */
  partial: boolean;
  progress?(done: number, of: number): void;
  /** the page was left or a new run began: stop making, keep nothing */
  live?(): boolean;
  rand?: () => number;
}
export interface MadePacks {
  review: Pack;
  /** null with `changesWhy` when there is nothing to compare with */
  changes: Pack | null;
  changesWhy: string;
  stats: {
    pictures: number; reviewFiles: number; flagged: number; duplicateGroups: number; problems: number; evidence: number;
    changed: number; added: number; removed: number; sampled: number; changesFiles: number;
  };
}

const enc = new TextEncoder(), dec = new TextDecoder();
const jsonl = (xs: readonly unknown[]): string => xs.map((x) => JSON.stringify(x)).join('\n') + (xs.length ? '\n' : '');
const ext = (type: string): string => (type === 'image/webp' ? 'webp' : 'jpg');

/** What a slide's record carries in a pack: the words and values, the answers and tables, the boxes and hits, where its preview is and why it is flagged. */
export interface Out extends Omit<Rec, 'set' | 'dataHash' | 'layoutHash'> { imgHash: string; preview?: string; evidence?: string; flags: string[]; duplicate?: number }

interface Made { pic: Pic; type: string; bytes: Uint8Array; jpgName: string }

export async function makePacks(i: MakeIn): Promise<MadePacks> {
  const names = new Set(i.names), live = i.live ?? ((): boolean => true);
  const states = i.names.filter((n) => STATE_FILE.test(n)).sort();
  // 1. every picture's record, its preview and its signature
  const made: Made[] = [];
  let done = 0;
  for (const n of states) {
    if (!live()) throw new Error('left');
    let rec: Rec | null = null;
    try { rec = recOf(n, JSON.parse(dec.decode((await i.read(n)) ?? new Uint8Array())) as StateFile); } catch { rec = null; }
    i.progress?.(++done, states.length);
    if (!rec) continue;
    const jpgName = n.replace(/\.json$/, '.jpg');
    const jpg = names.has(jpgName) ? await i.read(jpgName) : null;
    const t = jpg ? await i.tool.thumb(jpg, jpegSize(jpg)) : null;
    made.push({ pic: { rec, imgHash: jpg ? bytesSig(jpg) : '', sig: t?.sig ?? new Uint8Array(0) }, type: t?.type ?? '', bytes: t?.bytes ?? new Uint8Array(0), jpgName });
  }
  const pics = made.map((m) => m.pic);
  // 2. the findings that name a picture, the duplicates, the flags
  const places: string[] = [];
  for (const n of i.names.filter((x) => /(^|\/)findings\.json$/.test(x))) { const d = await i.read(n); if (d) places.push(...findingPlaces(dec.decode(d))); }
  const named = new Set(flaggedPictures(i.names, places));
  const groups = duplicateGroups(pics.filter((p) => p.sig.length));
  const dupOf = new Map<string, number>();
  groups.forEach((g, gi) => g.forEach((id) => dupOf.set(id, gi + 1)));
  const flagsById = new Map(made.map((m) => [m.pic.rec.id, flagsOf(m.pic.rec, named.has(m.jpgName), dupOf.has(m.pic.rec.id))]));
  // evidence: findings first, then cards past their foot, then collisions, then duplicates
  const rank = (f: string[]): number => (f.includes('finding') ? 0 : f.includes('past-foot') ? 1 : f.includes('collision') || f.includes('figure-fault') ? 2 : 3);
  const flaggedMade = made.filter((m) => flagsById.get(m.pic.rec.id)!.length && names.has(m.jpgName)).sort((a, b) => rank(flagsById.get(a.pic.rec.id)!) - rank(flagsById.get(b.pic.rec.id)!));
  const evidence = new Map(flaggedMade.slice(0, EVIDENCE_MAX).map((m) => [m.pic.rec.id, m.jpgName]));
  const problems: Problem[] = [];
  // (a run in several sizes has a timing.csv a size; a run on the device itself has the one)
  for (const n of i.names.filter((x) => /^([^/]+\/)?timing\.csv$/.test(x))) {
    const d = await i.read(n);
    if (d) problems.push(...problemsOf(n.includes('/') ? n.split('/')[0]! : DEVICE, dec.decode(d)));
  }
  const outOf = (m: Made): Out => {
    const { set: _set, dataHash: _d, layoutHash: _l, ...r } = m.pic.rec;
    const id = r.id, ev = evidence.get(id);
    return {
      ...r, imgHash: m.pic.imgHash, ...(m.type ? { preview: `tiles/${id}.${ext(m.type)}` } : {}), ...(ev ? { evidence: `evidence/${id}.jpg` } : {}),
      flags: flagsById.get(id)!, ...(dupOf.has(id) ? { duplicate: dupOf.get(id)! } : {}),
    };
  };
  const outs = new Map(made.map((m) => [m.pic.rec.id, outOf(m)]));
  const byId = new Map(made.map((m) => [m.pic.rec.id, m]));
  // (the run's own reports, and the section files REPORT.md links to)
  const reportFile = /^(REPORT\.md|README-FIRST\.md|README\.txt|findings\.json|manifest\.json)$/, sizeFile = /^([^/]+\/)?(timing\.csv|timing-summary\.txt|README\.txt)$/;
  const topFiles = i.names.filter((n) => reportFile.test(n) || sizeFile.test(n) || /^sections\/[^/]+\.md$/.test(n));
  const dupJson = JSON.stringify(groups.map((g, gi) => ({ group: gi + 1, ids: g, text: byId.get(g[0]!)?.pic.rec.text ?? '' })), null, 1);

  /** A pack of `ids`: their records and previews, the run's reports, the problems, the duplicates; evidence for those of them that have it. */
  const assemble = (ids: readonly string[], extra: Map<string, Uint8Array>, guide: string): Pack => {
    const mem = new Map<string, Uint8Array>(extra), list: string[] = [...extra.keys()], from = new Map<string, string>();
    const put = (name: string, data: Uint8Array | string): void => { mem.set(name, typeof data === 'string' ? enc.encode(data) : data); list.push(name); };
    put('START.md', guide);
    const rows: Out[] = [];
    for (const id of ids) {
      const o = outs.get(id), m = byId.get(id);
      if (!o || !m) continue;
      rows.push(o);
      if (o.preview) put(o.preview, m.bytes);
      if (o.evidence) { list.push(o.evidence); from.set(o.evidence, m.jpgName); }
    }
    put('slides.jsonl', jsonl(rows));
    put('duplicate-candidates.json', dupJson);
    put('problems.json', JSON.stringify(problems, null, 1));
    for (const n of topFiles) from.set(n, n), list.push(n);
    return { names: [...new Set(list)].sort(), async read(n) { return mem.get(n) ?? (from.has(n) ? i.read(from.get(n)!) : null); } };
  };

  const all = made.map((m) => m.pic.rec.id);
  const flaggedCount = [...flagsById.values()].filter((f) => f.length).length;
  const review = assemble(all, new Map(), reviewGuide({
    pictures: made.length, flagged: flaggedCount, groups: groups.length, problems: problems.length, evidence: evidence.size, truncated: flaggedMade.length > evidence.size,
  }));

  // 3. the baseline: compared with, then replaced
  const stats = {
    pictures: made.length, reviewFiles: review.names.length, flagged: flaggedCount, duplicateGroups: groups.length, problems: problems.length, evidence: evidence.size,
    changed: 0, added: 0, removed: 0, sampled: 0, changesFiles: 0,
  };
  const sets = [...new Set(pics.map((p) => p.rec.set))].sort();
  let changes: Pack | null = null, changesWhy = '';
  if (!pics.length) changesWhy = 'No slide of this run has a state file, so there is nothing to compare.';
  else if (!i.baseline) changesWhy = 'This browser gives the page no storage, so no baseline is kept: the next run cannot be compared with this one.';
  else {
    const diff: Diff = { added: [], removed: [], changed: [], same: [], noise: 0, tolerance: { changedMean: 0, changedMax: 0 } };
    const setNotes: { set: string; state: string; pictures: number; baseline?: { run: string; build: string; at: string; rows: number } }[] = [];
    const before = new Map<string, { row: BaseRow; set: string }>(), saves: { set: string; pics: Pic[]; drop: string[]; build: string }[] = [];
    for (const set of sets) {
      const mine = pics.filter((p) => p.rec.set === set), base = await readBaseline(i.baseline, set);
      const decks = new Set(mine.map((p) => p.rec.deck));
      if (!base) { setNotes.push({ set, state: 'no baseline yet: this run becomes it', pictures: mine.length }); saves.push({ set, pics: mine, drop: [], build: mine[0]!.rec.build }); continue; }
      const info = { run: base.meta.run, build: base.meta.build, at: base.meta.at, rows: base.meta.rows };
      if (base.meta.run === i.runId) {
        setNotes.push({ set, state: 'this run is already the baseline (a recovered run): nothing to compare it with', pictures: mine.length, baseline: info });
        continue;
      }
      const d = compareRuns(base.rows, mine, i.partial ? null : decks);
      diff.added.push(...d.added); diff.removed.push(...d.removed); diff.changed.push(...d.changed); diff.same.push(...d.same); diff.noise += d.noise; diff.tolerance = d.tolerance;
      for (const c of d.changed) before.set(c.key, { row: base.rows.get(c.key)!, set });
      setNotes.push({ set, state: `compared: ${d.added.length} new, ${d.changed.length} changed, ${d.removed.length} gone, ${d.same.length} unchanged`, pictures: mine.length, baseline: info });
      saves.push({ set, pics: mine, drop: d.removed, build: mine[0]!.rec.build });
    }
    const compared = setNotes.filter((s) => s.baseline && s.state.startsWith('compared'));
    if (!compared.length) {
      changesWhy = setNotes.every((s) => s.state.startsWith('no baseline'))
        ? 'There is no earlier run to compare with: this run is now the baseline, and the next run\'s AI Changes will be made from it.'
        : 'This run is already the baseline, so there is nothing earlier to compare it with.';
    }
    else {
      const keyToId = new Map(pics.map((p) => [p.rec.key, p.rec.id]));
      const sameSet = new Set(diff.same);
      const flaggedSame = pics.filter((p) => sameSet.has(p.rec.key) && flagsById.get(p.rec.id)!.length).map((p) => p.rec.key);
      // (the sample is of the unflagged: a flagged picture is in the pack whether or not it changed)
      const flaggedKeys = new Set(flaggedSame), rest = diff.same.filter((k) => !flaggedKeys.has(k));
      const sample = pickSample(rest, sampleSize(rest.length), i.rand);
      const ids = new Set<string>();
      for (const k of [...diff.added, ...diff.changed.map((c) => c.key), ...flaggedSame, ...sample]) { const id = keyToId.get(k); if (id) ids.add(id); }
      // pictures with a flag are in every changes pack, new or not: a defect that has stood for ten runs is still a defect
      for (const [id, f] of flagsById) if (f.length) ids.add(id);
      const extra = new Map<string, Uint8Array>();
      const sheet: { id: string; key: string; why: string[]; before?: { preview: string; title: string } }[] = [];
      for (const c of diff.changed) {
        const b = before.get(c.key)!, bytes = await i.baseline.readPreview(b.set, c.key);
        const entry: (typeof sheet)[number] = { id: c.id, key: c.key, why: c.why };
        if (bytes && b.row.previewType) { const p = `before/tiles/${c.id}.${ext(b.row.previewType)}`; extra.set(p, bytes); entry.before = { preview: p, title: b.row.title }; }
        extra.set(`before/${c.id}.txt`, enc.encode(b.row.text));
        sheet.push(entry);
      }
      const doc = {
        compared: compared.map((s) => s.set), sets: setNotes, added: diff.added.map((k) => keyToId.get(k) ?? k), removed: diff.removed, changed: sheet,
        unchanged: diff.same.length, unchangedFlagged: flaggedSame.length, sampled: sample.map((k) => keyToId.get(k) ?? k), flaggedKept: [...flagsById].filter(([, f]) => f.length).map(([id]) => id),
        previewNoise: diff.noise, tolerance: diff.tolerance, partialRun: i.partial,
        note: 'removed lists keys (size|talk|slide|beat...) of the baseline; a partial run reports none. Pictures that differ only under the tolerance are noise and are not exported.',
      };
      extra.set('changes.json', enc.encode(JSON.stringify(doc, null, 1)));
      changes = assemble([...ids], extra, changesGuide({
        changed: diff.changed.length, added: diff.added.length, removed: diff.removed.length, same: diff.same.length, sampled: sample.length, noise: diff.noise,
      }));
      Object.assign(stats, { changed: diff.changed.length, added: diff.added.length, removed: diff.removed.length, sampled: sample.length, changesFiles: changes.names.length });
    }
    // 4. this run is the baseline from now on (only if the page is still here to say so)
    if (live()) {
      for (const s of saves) {
        const rowsOut: BaseRow[] = [], previews = new Map<string, Uint8Array>();
        for (const p of s.pics) { const m = byId.get(p.rec.id)!; rowsOut.push(baseRowOf(p, m.type)); if (m.bytes.length) previews.set(p.rec.key, m.bytes); }
        try {
          await saveBaseline(i.baseline, { set: s.set, run: i.runId, build: s.build, at: new Date().toISOString() }, rowsOut, previews, s.drop);
        } catch (e) {
          changesWhy ||= `The baseline could not be saved (${String((e as Error)?.message ?? e)}): the next run cannot be compared with this one.`;
        }
      }
    }
  }
  return { review, changes, changesWhy, stats };
}

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

const reviewGuide = (n: { pictures: number; flagged: number; groups: number; problems: number; evidence: number; truncated: boolean }): string => [
  '# Slide review (AI Review)',
  '',
  `${n.pictures} pictures. Read REPORT.md first (the audit's findings), then problems.json and duplicate-candidates.json, then search slides.jsonl.`,
  '',
  'slides.jsonl has one line per picture: its id, talk, slide id, beat, choice (the button pressed), size, the card words (`text`), the numbers with units found in them (`values`),',
  'the question and its answers (`answer`: options as authored, which are right, which was selected, the feedback line as drawn), chart tables (`tables`),',
  'each card\'s box (`boxes`: its box, its content, how far the content runs past its foot), the collisions the page found (`hits`), the link that reopens the slide,',
  'the faults of the figure the page found (`faults`: names on names, names or the probe cut or covered, a stent drawn that the slide has not, one number said two ways),',
  '`flags` and the paths of its preview and evidence.',
  '',
  'Pair the phone and the Mac by talk, slide id, beat and choice number (`key`). A phone slide with two views has `view` (untucked and tucked, or teaching and instrument): check each.',
  '',
  'tiles/ holds a small preview of every picture, enough to judge the composition and not the small print.',
  `evidence/ holds the full-size picture of ${plural(n.evidence, 'flagged slide')} (a finding names it, a card runs past its foot, something collides or it is a duplicate)`
  + `${n.truncated ? ', the worst first, and no more than the cap: the rest are in the full export' : ''}. Ask for another by id; do not claim to have seen a picture you did not open.`,
  '',
  `duplicate-candidates.json: ${plural(n.groups, 'group')} of pictures of one slide with the same words and the same picture after different buttons were pressed.`,
  'Check what the slide should do before calling one a defect: some buttons change nothing visible.',
  '',
  `problems.json: ${plural(n.problems, 'picture')} not taken or failed (skipped for a moving figure, a failed check, a wrong feedback line). A failed capture has no picture; this is how to find it.`,
  'The timing.csv of each size has the rest.',
  '',
  `${plural(n.flagged, 'picture')} flagged. Values are found in the words by pattern (a number followed by a unit); a number drawn on a gauge or chart without words is in \`tables\` or not here.`,
  'Nothing here was run live: no button was pressed by the reviewer, and the previews are of one browser at one screen size.',
  '',
].join('\n');

const changesGuide = (n: { changed: number; added: number; removed: number; same: number; sampled: number; noise: number }): string => [
  '# Changes since the last run (AI Changes)',
  '',
  `${n.changed} changed, ${n.added} new, ${n.removed} gone, ${n.same} unchanged. Read changes.json first: for every changed picture it says why (text, data, layout or picture)`,
  'and, where the baseline kept one, the preview from before (before/tiles/) and its words (before/<id>.txt).',
  '',
  'slides.jsonl and tiles/ hold the new and changed pictures, every flagged picture (a defect that has stood for ten runs is still one),',
  `and ${n.sampled} unchanged ones picked at random, so a defect in a slide nobody touched can still be found.`,
  'REPORT.md, findings.json, problems.json and the timing of the complete current run are here too.',
  '',
  `${plural(n.noise, 'picture')} had different bytes but stood under the tolerance in changes.json (encoder or render noise) and are not exported.`,
  'The tolerance is a first guess: a very small change to one slide can sit under it. For an exact check use the full export.',
  '',
  'The baseline is the last run on this browser at the same screen size and look; a run at another size or look has none.',
  'Everything else about reading the slides is in the AI Review pack\'s START.md.',
  '',
].join('\n');

