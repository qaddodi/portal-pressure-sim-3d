import {
  AIR_MM, BAND_MM, COVER_FIG_SHARE, FIG_STEPS, FIT_MM, HEAD_CHARS, HERO_SHARE, KEY_MM, LINES_CHARS, MAX_MEASURE_MM, MIN_FIG_SHARE, PLATE_GAP_MM,
  type Plate, type Story, WIDOW_CHARS, bleedOf, captionMm, chartWidest, colOf, figShare, figWMax, fill, freeEdge, plateEls, plateHolds, plateOf,
  roomOf, sentencesOf,
} from './notes-wrap.ts';
import {
  BESIDE_SKIP, CROWD_PAIRS, FREE_SHARE, GROUP_TALL_SHARE, GROW_MM, LEAD_LINES, LIFT_MIN_MM, MAX_FIG_SHARE, PANEL_MIN_SHARE, SHRINK_KEEP, SIDE_FIG_SHARE,
  SIDE_W_SHARE, SNUG_MM, SNUG_TRIES, type Took, type Try, type Unit, WORDS_MM, gridShift, joined, panelShare, plateShare, restUnits, wideOf,
  wordBits,
} from './notes-lay-base.ts';
import { namesCrowded } from './figures/names-dom.ts';
import { readMetric } from '../layout-snap.ts';
import type { LayCtx } from './notes-lay-ctx.ts';

/** The plate part of the composer's closure (notes-pages.ts composer): installs its functions on the shared LayCtx. */
export function installPlate(ctx: LayCtx): void {
  const { doc, o, aims, toc } = ctx;

  /** A story's plate on this sheet: under what the current region holds (balanced) or across its empty head, its figure as large as the room left allows (times the version's scale) and no smaller
   * than `least` of that, its words filled beside the figure; the units that go on under it, or null (the sheet as it was) when it ... (full text: docs/notes-lay-comments.md) */
  ctx.heroOff = false;
  ctx.tryPlate = (s: Story, t: Try, least = MIN_FIG_SHARE, under = false, atFoot = false): HTMLElement[] | null => {
    const above = ctx.region, aboveUnits = joined(ctx.placed), back = ctx.standing();
    // (`atFoot`: a figure with no words of its own (headless) set at the sheet's foot, under the region that holds the words before it, which go on filling that region over it (the journal's
    // float at a page's foot): set under its words, between two regions, the words after it could not fill the room left under it, a ... (full text: docs/notes-lay-comments.md)
    if (atFoot && (ctx.regionEmpty() || ctx.kidsOf(ctx.sheet).some((k) => ctx.classed(k, 'at-foot')) || s.head.length || s.paras.length)) return null;
    /** the least height the region's words take, mm, balanced (atFoot) */
    const need = atFoot ? ctx.leastOf(aboveUnits) : 0;
    if (need == null) return null;
    // (a region that cannot end level keeps the plate off this sheet: what it holds is never floated past the plate's heading, where it would read as the next block's (Varices 8, 13 Dec)) (never
    // over a chart alone in its column beside an empty one: the block goes on in the empty column instead, its heading and words ... (full text: docs/notes-lay-comments.md)
    if (!atFoot && !ctx.regionEmpty() && !ctx.balance()) return null;
    const wasEmpty = !atFoot && ctx.regionEmpty();
    // (a sheet with nothing on it, not even the cover: a figure is as large there as the sheet allows)
    const bare = ctx.fresh() && !ctx.bandsOf(ctx.sheet).length;
    const b = doc.createElement('div');
    b.className = 'band plate-band';
    if (atFoot) {
      b.classList.add('at-foot');
      ctx.sheet.insertBefore(b, ctx.foot);
    } else if (wasEmpty) ctx.sheet.insertBefore(b, ctx.region);
    else {
      ctx.sheet.insertBefore(b, ctx.tail());
      ctx.newRegion();
    }
    // (words do not wait to start level with the picture: where the column they stand in ends short over the plate, they follow it up, and only pictures stand beside them (owner, 25 Dec))
    const short = !o.rule?.wait && !atFoot && !wasEmpty && !s.lead && !s.head.length && !s.line && !s.eqs && !(s.hero || s.group) ? ctx.colsIn(above) : [];
    let held: HTMLElement | null = null;
    const unlift = (): void => { if (held) ctx.drop(held); held = null; };
    const lift = (e: { plate: HTMLElement; text: HTMLElement }, side: 'l' | 'r', wide: number): void => {
      const mine = short[side === 'r' ? 0 : 1], other = short[side === 'r' ? 1 : 0], last = mine ? ctx.kidsOf(mine).at(-1) : undefined;
      if (!mine || !other || !last) return;
      const foot = (k: HTMLElement): number => ctx.pageTop(k) + readMetric(k, 'offsetHeight'), end = foot(last);
      const up = ctx.mm(ctx.pageTop(e.text) - end) - BAND_MM / 2;
      if (!(up >= LIFT_MIN_MM) || ctx.kidsOf(other).some((k) => foot(k) > end + 1 && !pictures(k))) return;
      const sp = doc.createElement('div'), room = ctx.mm(readMetric(mine, 'clientHeight') - (end - ctx.pageTop(mine)));
      sp.className = side === 'r' ? 'plate-sp r' : 'plate-sp';
      sp.style.setProperty('width', `${wide.toFixed(2)}mm`); sp.style.setProperty('height', `${up.toFixed(2)}mm`);
      e.text.insertBefore(sp, e.text.firstElementChild);
      e.text.style.setProperty('margin-top', `${(-up).toFixed(2)}mm`);
      e.plate.setAttribute('data-lift', up.toFixed(2));
      // (the column keeps the room the words took, so nothing is set there again and no measure reads it as blank)
      held = doc.createElement('div');
      held.className = 'lift-room';
      held.style.setProperty('height', `${Math.max(0, room - 0.5).toFixed(2)}mm`);
      mine.append(held);
    };
    /** Nothing but figures and their captions: no line of running words to read out of order. */
    const pictures = (e: HTMLElement): boolean => e.matches('figure') || (!ctx.wordsOnly(e) && ctx.kidsOf(e).every(pictures));
    const fail = (): null => {
      unlift();
      ctx.drop(b);
      if (atFoot) { ctx.asWas(aboveUnits, back); return null; }
      // (laid again as they were, the columns go on from where they had reached: a block set in them next follows in its order)
      if (!wasEmpty) { ctx.drop(ctx.region); ctx.region = above; ctx.asWas(aboveUnits, back); } else ctx.col = ctx.region.firstElementChild as HTMLElement;
      return null;
    };
    // (the figure on the side its names stand on, the words on the other, so the names face the margin, never the words (owner, 15 Dec); a figure named on both sides alternates)
    const side: 'l' | 'r' = !s.left ? 'l' : s.names ?? ((ctx.plates + ctx.laidPlates) % 2 === 1 && !s.lead ? 'r' : 'l');
    // (a group of panels is the page's width as a hero is, set smaller by a version's scale)
    const big = s.hero || s.group;
    // (the title beside the figure where the block is an ordinary plate with a title; the knob is read last, so a version that differs only in it lays the same sheet where this does not apply)
    const headBeside = !big && !s.lead && !s.hero && s.head.length > 0 && t.sideHead === true;
    // (beside its title the figure may be as large as the room allows: up to SIDE_W_SHARE of the page wide and SIDE_FIG_SHARE of its height, the words narrowing beside it to fill, owner 16 Dec)
    const rows = side === 'r' ? s.left! : s.rows, share = headBeside ? SIDE_W_SHARE : plateShare(big, s.half, t.scale);
    const page = roomOf(o.box), avail = ctx.room() - need;
    // (a figure beside its words may run past the type area at its outer side, into the margin and off the paper where it draws and names nothing there: the bigger it is printed, the more it
    // says, magazine style (owner, 15 Dec). `pw` is the width the figure may spread over, the bled side included; the words keep the measure they had)
    const svgOf = (e: HTMLElement): HTMLElement | null => (e.tagName.toLowerCase() === 'svg' ? e : ctx.kidsOf(e).map(svgOf).find(Boolean) ?? null);
    const svgEl = svgOf(s.fig) ?? undefined, bleedW0 = Math.min(figWMax(page.w, share), figShare(page.h) * s.aspect);
    // (names stop the bleed where they stop: text keeps the type area, only the drawing goes into the margin)
    const bleed = big || t.bleed === false ? 0 : bleedOf(freeEdge(svgEl, side), bleedW0);
    const pw = page.w + bleed;
    // (a hero is as tall as HERO_SHARE of the room and never made smaller by a version's scale: it is the page's picture) (a group of tall panels, a 2 x 2 of a figure and its monitor, is as tall
    // as GROUP_TALL_SHARE of the page where that lets it span the measure: at a hero's height it stood in the middle with 45% of the width blank, outside audit 14 Dec item 10)
    const heroH = s.group ? Math.max(HERO_SHARE * page.h, Math.min(GROUP_TALL_SHARE * page.h, figWMax(page.w, share) / s.aspect)) : HERO_SHARE * page.h;
    const full = Math.min(big ? heroH : headBeside ? SIDE_FIG_SHARE * page.h : figShare(page.h), figWMax(pw, share) / s.aspect) - (big ? t.give ?? 0 : 0);
    // (the plate rule's least height (design lead, 14 Dec, items 13 and 31; plateHolds): a figure beside words no narrower than its names allow at 6.5 pt, nor than leaves its words a line of 112
    // mm at its widest. It replaces the shares a figure was shrunk to (60%, 40% under the cover); a version's smaller scale never ... (full text: docs/notes-lay-comments.md)
    const ext = Math.max(0, ...rows), minW = big ? 0 : Math.max(s.floorW, ext > 0 ? (pw - AIR_MM - MAX_MEASURE_MM) / ext : 0), minH = minW / s.aspect;
    if (!big && minH > full + 1e-6) return fail();
    const want = s.hero ? full : Math.max(Math.min(full * t.scale, big ? full : (headBeside ? SIDE_FIG_SHARE : MAX_FIG_SHARE) * page.h, figWMax(pw, share) / s.aspect), minH);
    // (the head first, alone, to know what height is left for the figure)
    const capAt = !big && s.key === true ? (t.capAcross ? 'foot' : t.capBeside ? 'text' : false) as false | 'foot' | 'text' : false, across = capAt !== false;
    const trial = plateEls(s, plateOf(rows, s.aspect, pw, want, s.key, share, s.cap, bleed, across), side, bleed, headBeside, capAt);
    b.append(trial.plate);
    ctx.drop(trial.body);
    const capW = across ? pw : Math.min(figWMax(pw, share), want * s.aspect) - bleed;
    const can = avail - ctx.mm(readMetric(b, 'offsetHeight')) - PLATE_GAP_MM - (s.key ? (s.cap ? captionMm(s.cap, capW) : KEY_MM) : 0) - FIT_MM;
    ctx.drop(trial.plate);
    // (`under`: a group's picture that waited, set under its block's words, as small as its names allow at NAME_FLOOR_PT: the floor is the hard rule there, the panels' least share
    // gives way to it (design lead ruling A, 14 Dec pm). A group whose panels name nothing keeps the least share)
    const floorH = under && s.floorW > 0 ? s.floorW / s.aspect : 0;
    if (can < (floorH || (big ? least * want : minH))) return fail();
    // (the panels of a group are never printed under PANEL_MIN_SHARE of the measure, except on a bare sheet, where nothing larger can be had) (on a bare sheet the largest size stands even when
    // its panels come under the least, nothing larger being had; a smaller one never does: the figure is not shrunk there to keep the ... (full text: docs/notes-lay-comments.md)
    const wide = (h: number): boolean => !s.group || (floorH > 0 && h >= floorH - 1e-6)
      || panelShare(s, Math.min(h * s.aspect, figWMax(page.w, share)), page.w) >= PANEL_MIN_SHARE || (bare && h >= Math.min(want, can) - 1e-6);
    if (!wide(Math.min(want, can))) return fail();
    // (a figure of height h, its words filled beside it: null when the plate leaves the columns no room)
    let loose = false, stage = 0;
    const attempt = (h: number): { plate: HTMLElement; rest: HTMLElement[]; g: Plate; took: Took } | null => {
      let g = plateOf(rows, s.aspect, pw, h, s.key, share, s.cap, bleed, across);
      // (the plate rule: names never under 6.5 pt, lines beside never past 112 mm; a figure that cannot keep both goes in a column (plateHolds). A hero or a group spans the page)
      if (!big && !plateHolds(g.figW, Math.max(0, ...rows), pw, s.floorW)) return null;
      const build = (): ReturnType<typeof plateEls> => {
        const e = plateEls(s, g, side, bleed, headBeside, capAt);
        // (a chart beside the figure keeps a column's width)
        e.text.style.setProperty('--col', `${colOf(page.w).toFixed(2)}mm`);
        unlift();
        for (const k of ctx.kidsOf(b)) ctx.drop(k);
        b.append(e.plate);
        lift(e, side, page.w - colOf(page.w));
        return e;
      };
      let els = build();
      // (the figure stands in its plate out of the flow (position: absolute), so the plate is as tall as its plan, which sized the legend from its letters: a group's legend, its panel row and its
      // scale and artery keys ran past the plan, and past the page's foot, unseen by every measure (gastric-varices Figs 7 and 8 ... (full text: docs/notes-lay-comments.md)
      const real = ctx.mm(readMetric(els.body.firstElementChild as HTMLElement, 'offsetHeight')), plan = g.steps.reduce((a, x) => a + x.h, 0);
      if (s.key && !across && real > plan + 0.3) {
        g = plateOf(rows, s.aspect, pw, h, s.key, share, { ...(s.cap ?? { chars: 0, row: false }), mm: real - g.figH }, bleed);
        els = build();
      }
      // (page 1's running order beside the opening figure, after its words, its readings and its chart, where it fits (the approved samples, 14 Dec))
      const fh = (g.steps.reduce((a, x) => a + x.h, 0) * 96) / 25.4;
      const over = (): boolean => readMetric(els.body, 'offsetHeight') > fh + 0.5;
      // (the last stage: the objectives a compact list at the head of the words beside the figure, above block 1's words, where no size sets them under it (design lead, 14 Dec pm:
      // "Readers expect the aims before the content"); block 1's opening paragraph keeps the talk's one initial, raised in its line (L7, 15 Dec: no initial on the opening page))
      aims?.classList.toggle('aims-side', false);
      const aside = stage === 3 && !ctx.aimsOut && !!aims && ctx.kept === 0;
      if (aside) { aims!.classList.add('aims-side'); els.text.append(aims!); if (over()) { ctx.drop(aims!); aims!.classList.toggle('aims-side', false); } }
      const beside = aside && !!aims!.parentElement;
      const st = { ...s, ...(toc && !ctx.aimsOut ? { after: [...s.after, toc] } : {}), ...(beside ? { raised: true } : {}) };
      let rest = fill(st, els.text, over, ctx.drop);
      // (the caption after the words beside the figure: where it does not fit there, this version does not hold)
      if (els.cap) {
        els.text.append(els.cap);
        if (over()) return null;
      }
      // (page 1's objectives a band across the sheet under the opening plate (his pick on the outside reviews, 13 Dec, "Figure first"; the samples' band, 14 Dec), counted in the room the columns
      // keep, so the figure is sized with them on the sheet; the running order that found no room beside the figure joins the band ... (full text: docs/notes-lay-comments.md)
      if (!ctx.aimsOut && aims && ctx.kept === 0 && !beside && stage !== 3 && (loose || rest.every((e) => ctx.classed(e, 'rail')))) {
        b.append(aims);
        if (ctx.room() < FIT_MM) ctx.drop(aims);
        const t = aims.parentElement ? rest.find((e) => ctx.classed(e, 'rail')) : undefined;
        if (t) { b.append(t); if (ctx.room() < FIT_MM) ctx.drop(t); else rest = rest.filter((e) => e !== t); }
      }
      // (all of the block beside its figure: the words after it go on there, a whole unit at a time, while they fit (design lead, 15 Dec: text never waits for a figure; the paper beside a figure
      // whose own words ended stood blank, 3 to 15% of the page on the 8 talks)) (and where what is left of the block is its figures ... (full text: docs/notes-lay-comments.md)
      const waitsOnly = rest.length > 0 && !(!ctx.aimsOut && ctx.kept === 0) && rest.every((e) => !ctx.wordsOnly(e) || ctx.classed(e, 'src'));
      const took = atFoot ? null : !rest.length ? ctx.besideMore(els.text, over) : waitsOnly ? ctx.besideMore(els.text, over, restUnits(s, rest)) : null;
      if (atFoot ? ctx.relay(aboveUnits, null) : ctx.room() >= FIT_MM) return { plate: els.plate, rest, g, took };
      for (const k of ctx.kidsOf(b)) ctx.drop(k);
      return null;
    };
    // (whether what is left of the block fits the columns under the plate, on this sheet; the columns are left empty again)
    const keeps = (rest: HTMLElement[]): boolean => {
      if (atFoot) return ctx.relay(aboveUnits, null);
      const ok = ctx.relay(restUnits(s, rest), null);
      for (const c of ctx.colsIn(ctx.region)) c.replaceChildren();
      ctx.col = ctx.region.firstElementChild as HTMLElement;
      ctx.placed = [];
      return ok;
    };
    // (the figure as large as the room allows; smaller, down to MIN_FIG_SHARE of its size, when that keeps the whole block on its sheet, so a chart or a case is not left alone at
    // the head of the next sheet beside an empty column; when no size keeps it, the largest size that fits the sheet at all)
    const top = Math.min(want, can);
    // (a hero keeps the largest size that fits: the rest of its block goes on in the columns, on the next sheet if need be) (the opening figure, under the cover, is as large as leaves page 1 its
    // objectives (his pick: they follow Fig. 1 on page 1), not set smaller to keep its readings and chart there: page 1 opens on a ... (full text: docs/notes-lay-comments.md)
    const opening = !ctx.aimsOut && ctx.kept === 0;
    // (the front matter on page 1: the objectives in the band under the opening figure, and the running order beside the figure or in the band, so neither opens page 2 nor stands after block 1's
    // words (design lead's A4, 14 Dec: "In this chapter" on page 2 in meso-rex, cause-treated, gastric-varices and five more)) ... (full text: docs/notes-lay-comments.md)
    const front = (a: { plate: HTMLElement; rest: HTMLElement[] }): boolean => {
      const set = !aims || !!aims.parentElement, railSet = !a.rest.some((e) => ctx.classed(e, 'rail'));
      const lead = !s.lead || !!a.plate.querySelector('p.lead') || ctx.room() >= (LEAD_LINES + 1) * BAND_MM;
      return lead && (stage >= 2 ? set : stage === 1 ? set && railSet : (set && railSet) || (!!aims && !aims.parentElement && keepsFront(a.rest)));
    };
    const keepsFront = (rest: HTMLElement[]): boolean => {
      const us = restUnits(s, rest), at = us.findIndex((x) => ctx.classed(x.el, 'rail'));
      us.splice(at < 0 ? us.length : at, 0, ctx.aimsUnit());
      const ok = ctx.relay(us, null);
      for (const c of ctx.colsIn(ctx.region)) c.replaceChildren();
      ctx.col = ctx.region.firstElementChild as HTMLElement;
      ctx.placed = [];
      return ok;
    };
    const steps = big ? [...FIG_STEPS, MIN_FIG_SHARE, least].map((k) => k * want) : [...FIG_STEPS.map((k) => k * want).filter((h) => h > minH), minH];
    // (a waiting group set under its words steps down from the room's height to its names' floor: its caption and keys print taller than they are planned, so the room's own height
    // can run the sheet over by a millimetre)
    const downTo = floorH > 0 ? [...Array.from({ length: 13 }, (_, i) => top * (0.95 - 0.05 * i)).filter((h) => h > floorH), floorH] : [];
    const sizes = (under ? [top, ...downTo] : s.hero ? [top] : [top, ...steps.filter((h, i, a) => h < top - 1 && a.indexOf(h) === i)]).filter(wide);
    let laid: { plate: HTMLElement; rest: HTMLElement[]; g: Plate; took: Took } | null = null, fits: number | null = null;
    let at = -1;
    // (the opening is tried in four stages: first for the size that keeps block 1 whole and the front matter after it on page 1; failing that, the band under the figure takes the objectives and
    // the running order beside them; failing that, the objectives alone, the figure down to its names' floor (design lead, 14 Dec pm ... (full text: docs/notes-lay-comments.md)
    const floorFig = s.floorW > 0 ? s.floorW / s.aspect : 0;
    const toFloor = !opening || !(floorFig > 0) ? sizes : [...sizes, ...Array.from({ length: 19 }, (_, i) => top * (0.9 - 0.05 * i)), floorFig]
      .filter((h, i, a) => h >= floorFig - 1e-6 && h <= top + 1e-6 && a.indexOf(h) === i).sort((x, y) => y - x).filter(wide);
    // (and last, for a group whose panels' least share leaves page 1 no line of the opening words: down to its names' floor, the hard rule (ruling A, 14 Dec pm), as its
    // picture is set under its words; the objectives in the band as in stage 2 (L7))
    const leadSizes = opening && s.group && s.lead && floorFig > 0
      ? [...Array.from({ length: 19 }, (_, i) => top * (0.95 - 0.05 * i)), floorFig].filter((h) => h >= floorFig - 1e-6 && h < top - 1e-6 && !wide(h)) : [];
    let tried = sizes;
    // (the objectives start each version off the sheets: one laid by the version tried before stood in its column still, and read as set under this figure, so every later
    // version kept the figure at its largest whether or not they fitted)
    if (opening && aims?.parentElement) ctx.drop(aims);
    for (const p of opening ? [0, 1, 2, 3, 4] : [0]) {
      stage = p;
      loose = p > 0;
      tried = p === 2 ? toFloor : p === 4 ? leadSizes : sizes;
      for (const [i, h] of tried.entries()) {
        // (the opening figure is not set smaller than SHRINK_KEEP of its size for the objectives: they go beside it, in stage 3)
        if (opening && p < 3 && h < SHRINK_KEEP * top - 1e-6) continue;
        const a = attempt(h);
        if (!a) continue;
        if (fits == null) { fits = h; at = i; }
        if (opening ? front(a) : keeps(a.rest)) { laid = a; at = i; break; }
        ctx.drop(a.plate);
      }
      if (laid) break;
    }
    // (the front matter kept on page 1 after all of block 1, in the columns: where the version judge counts the objectives as out of their place (aimsOff), this is their place)
    ctx.frontKept = opening && !loose && !!laid && !!aims && !aims.parentElement;
    const kept1 = !!laid;
    if (!laid && fits != null) laid = attempt(fits);
    if (!laid) return fail();
    // (the steps of `sizes` are a tenth of the figure apart, so the size kept could be up to a tenth smaller than the room allows, and the sheet's foot stood blank under it (Day 2,
    // 14 Dec): the largest size between it and the step above that still fits (and keeps what it kept) is found by halving, to GROW_MM)
    if (t.grow && at > 0 && !s.hero) {
      let lo = tried[at]!, hi = tried[at - 1]!, ok = true;
      while (hi - lo > GROW_MM) {
        const mid = (lo + hi) / 2;
        ctx.drop(laid.plate);
        const a = attempt(mid);
        if (a && (!kept1 || (opening ? front(a) : keeps(a.rest)))) { laid = a; lo = mid; ok = true; } else { if (a) ctx.drop(a.plate); hi = mid; ok = false; }
      }
      if (!ok) laid = attempt(lo) ?? laid;
    }
    // (words that end well above the figure's foot: the figure is set to the words' depth, so no blank stands beside it (magazine review 13 Dec, fault 2);
    // a figure that shrinks gives the words more measure, so it is measured again, at most SNUG_TRIES times, never under the last of FIG_STEPS of its size; the opening figure too, 14 Dec)
    for (let k = 0; k < SNUG_TRIES && !s.hero && !opening && t.snug !== false && !laid.plate.getAttribute('data-lift'); k++) {
      const deep = ctx.wordsDeep(laid.plate), h = Math.max(deep + SNUG_MM, FIG_STEPS.at(-1)! * want, least * want);
      if (!(deep > 0) || laid.g.figH - h < SNUG_MM || !wide(h)) break;
      const was = laid.g.figH, n0 = laid.rest.length, kept0 = keeps(laid.rest);
      ctx.drop(laid.plate);
      const a = attempt(h);
      if (a && a.rest.length <= n0 && (keeps(a.rest) || !kept0)) { laid = a; continue; }
      if (a) ctx.drop(a.plate);
      laid = attempt(was) ?? laid;
      break;
    }
    // (a figure with no words beside it grows to a hero's size, centred: decisions.md, figures take the blank when there is not enough text (varices p5))
    if (!ctx.heroOff && !big && !headBeside && !opening && !atFoot && !under && !laid.took && !(ctx.wordsDeep(laid.plate) > 0)) {
      ctx.drop(laid.plate);
      fail();
      const hero = ctx.tryPlate({ ...s, hero: true }, t, least, under, atFoot);
      if (hero) return hero;
      ctx.heroOff = true;
      try { return ctx.tryPlate(s, t, least, under, atFoot); } finally { ctx.heroOff = false; }
    }
    const { plate, rest, g } = laid;
    ctx.tookBeside = laid.took;
    plate.classList.toggle('open', rest.length > 0);
    // (a paragraph that runs on past the figure goes on in the column under it on the words' baseline grid, on the next line under the plate's foot, with no gap of its own
    // (design lead, 14 Dec: ordinary runaround, "the baseline grid carries straight through"); the break beside the figure is between sentences, so never on a hyphenated line (fill))
    const goesOn = rest[0];
    if (goesOn && ctx.classed(goesOn, 'say') && ctx.classed(goesOn, 'cont') && ctx.kidsOf(b).length === 1) {
      const body = plate.querySelector?.('.plate-body') as HTMLElement | null | undefined, text = plate.querySelector?.('.plate-text') as HTMLElement | null | undefined;
      // (the last line beside the figure is the foot of the last of its words, placed from the plate's body, the box the words and the figure stand in)
      // (both from the page's top, through their offset parents: the plate's caption can stand under its body, so the plate's foot is the band's)
      const last = text ? ctx.kidsOf(text).filter((k) => !ctx.classed(k, 'plate-sp')).at(-1) : undefined;
      const gap = body && last ? ctx.mm(ctx.pageTop(b) + readMetric(b, 'offsetHeight') - ctx.pageTop(last) - readMetric(last, 'offsetHeight')) : NaN;
      const shift = Number.isFinite(gap) ? gridShift(gap) : 0;
      if (shift > 0.05) goesOn.style.setProperty('margin-top', `${shift.toFixed(2)}mm`); else goesOn.style.removeProperty('margin-top');
    }
    // (a group with no words beside it stands in the middle of the measure, not at one side of blank paper: critic round 5, Budd-Chiari Fig. 1)
    const centred = (s.group || s.hero) && !(ctx.wordsDeep(plate) > 0);
    plate.classList.toggle('at-c', centred);
    if (centred) plate.style.setProperty('--fx', `${Math.max(0, (page.w - g.figW) / 2).toFixed(2)}mm`);
    ctx.laidPlates++;
    ctx.shrunk += Math.max(0, 1 - g.figH / Math.max(1, full));
    if (capAt === 'text') { const sv = s.fig.querySelector('svg'); if (sv && namesCrowded(sv, g.figW) >= CROWD_PAIRS) ctx.crowdedBeside = true; }
    // (at the foot, the region over it goes on from where its words reach)
    if (atFoot) ctx.relay(aboveUnits, null);
    else { ctx.col = ctx.region.firstElementChild as HTMLElement; ctx.placed = []; }
    return rest;
  };
  /** How deep a plate's words reach under its top, mm (what is beside the figure, not the floats that trace it); 0 when it cannot be read. */
  ctx.wordsDeep = (plate: HTMLElement): number => {
    const text = plate.querySelector?.('.plate-text') as HTMLElement | null | undefined;
    const ks = text ? ctx.kidsOf(text).filter((k) => !ctx.classed(k, 'plate-sp')) : [];
    // (lifted words can end above the figure's top and are words beside it all the same)
    const deep = Math.max(ks.length && plate.getAttribute('data-lift') ? 1 : 0, ...ks.map((k) => readMetric(k, 'offsetTop') + readMetric(k, 'offsetHeight')));
    return Number.isFinite(deep) ? ctx.mm(deep) : 0;
  };
  /** A wide algorithm on this sheet: the columns above it balanced (they end level, as above a plate), the chart in a band across both at its natural size, a new region under it for what follows.
   * 'ok' when it is laid, 'end' when the room left cannot hold it (it opens the next sheet), null when it is taller than a whole ... (full text: docs/notes-lay-comments.md) */
  ctx.wideStep = (u: Unit): 'ok' | 'end' | null => {
    const above = ctx.region, aboveUnits = joined(ctx.placed), wasEmpty = ctx.regionEmpty(), wasFresh = ctx.fresh(), back = ctx.standing();
    if (!wasEmpty && !ctx.balance() && !ctx.balance(true)) return null;
    const b = doc.createElement('div');
    b.className = 'band wide-band';
    if (wasEmpty) ctx.sheet.insertBefore(b, ctx.region); else { ctx.sheet.insertBefore(b, ctx.tail()); ctx.newRegion(); }
    // (in a copy of its block's section, so the block's own styles reach it)
    const holderEl = u.from ? u.from.cloneNode(false) as HTMLElement : doc.createElement('div');
    if (u.from) { ctx.fromOf.set(holderEl, u.from); if (!u.first) holderEl.classList.add('cont'); }
    holderEl.append(u.el, ...(u.tail ? [u.tail] : []));
    b.append(holderEl);
    if (ctx.room() >= FIT_MM) { ctx.col = ctx.region.firstElementChild as HTMLElement; ctx.placed = []; return 'ok'; }
    ctx.drop(b);
    if (!wasEmpty) { ctx.drop(ctx.region); ctx.region = above; ctx.asWas(aboveUnits, back); } else ctx.col = ctx.region.firstElementChild as HTMLElement;
    return wasFresh ? null : 'end';
  };
  /** A wide unit and the units of its block after it (its words, its question; not its sources line, which closes the block under the table) as they go when the table follows the words:
   *  the heading as a unit of the columns, the words, then the table alone, marked `later`. `n`: how many units of the queue they replace. Null when nothing could go before the table. */
  ctx.besideFirst = (u: Unit, q: readonly Unit[]): { n: number; units: Unit[] } | null => {
    const fig = wideOf(u)!, head = u.el === fig ? [] : ctx.kidsOf(u.el).slice(0, -1);
    let n = 1;
    while (n < q.length && q[n]!.from === u.from && !q[n]!.story && !q[n]!.band && !wideOf(q[n]!) && !q[n]!.el.matches('p.src')) n++;
    if (!head.length && n === 1) return null;
    const shell = (kids: readonly HTMLElement[]): HTMLElement => {
      const e = u.el.cloneNode(false) as HTMLElement;
      e.append(...kids.map((k) => k.cloneNode(true) as HTMLElement));
      return e;
    };
    // (the block's Sources line, kept with the last words that go first, closes the block under the table as before (L3))
    const lastWords = n > 1 ? q[n - 1]! : null, tail = u.tail ?? lastWords?.tail;
    const table: Unit = { ...u, el: u.el === fig ? fig.cloneNode(true) as HTMLElement : shell([fig]), first: !head.length && u.first, later: true, tail };
    const words = q.slice(1, n).map((x) => (x === lastWords ? { ...x, tail: undefined } : x));
    return { n, units: [...(head.length ? [{ ...u, el: shell(head), last: false, tail: undefined }] : []), ...words, table] };
  };
  ctx.aimsUnit = (): Unit => ({ el: aims!, from: null, first: true, last: true });
  ctx.tocUnit = (): Unit[] => (toc ? [{ el: toc, from: null, first: true, last: true }] : []);

  /** Lays the units after a plate's block (nextUnits) in the words' box beside its figure, in order, while the box stays within the figure's height (`over`): words only, a heading only with the
   * first words it heads, a paragraph that does not fit whole broken between its sentences there, its rest going on in the columns ... (full text: docs/notes-lay-comments.md) */
  ctx.besideMore = (text: HTMLElement, over: () => boolean, own: readonly Unit[] = []): Took => {
    const list = [...own, ...ctx.nextUnits], skipped: Unit[] = [], skippedAt: number[] = [], grown: { at: number; n: number; u: Unit }[] = [];
    let i = 0, used = 0, rest: Unit | null = null;
    const pass = (u: Unit, at: number): void => { skipped.push(u); skippedAt.push(at); };
    while (i < list.length) {
      const u = list[i]!;
      // (a block set as a plate: taken apart, its heading and words in the stream, its figure waiting as a plate with no heading of its own)
      if (u.story && !u.band && skipped.length < BESIDE_SKIP) {
        const pieces = u.fallback ?? [], words1 = pieces[0] ? ctx.wordsPast(pieces[0], pieces.slice(1)) : undefined;
        const sp = pieces[0] && words1 ? ctx.headAhead(pieces[0], words1, pieces[0]) : null;
        if (sp) {
          const parts = [sp.head, ...pieces.slice(1)];
          list.splice(i, 1, ...parts);
          grown.push({ at: i, n: parts.length, u });
          pass({ ...sp.fig, band: ctx.headless(u.story) }, i);
          continue;
        }
      }
      if (u.story || u.band || wideOf(u) || ctx.classed(u.el, 'rail') || ctx.classed(u.el, 'aims')) break;
      // (a figure, a chart or a table of the stream waits: it follows the words laid here, right under the plate, in its order, and the words after it come up beside the figure
      // (text never waits for a figure: Sites 4, 15 Dec, a chart next in line left the third of the page beside the lobule blank))
      if (ctx.carriesFig(u.el, 8) || !ctx.wordsOnly(u.el)) {
        if (skipped.length >= BESIDE_SKIP) break;
        // (a unit that carries its block's heading is taken apart: the heading goes on in the stream, its figure waits; passed whole, its words printed before it (tips-complete p2, kind J))
        if (ctx.kidsOf(u.el).some(ctx.headish)) {
          const sp = ctx.headAhead(u, ctx.wordsPast(u, list.slice(i + 1)), u);
          if (!sp) break;
          list.splice(i, 1, sp.head);
          grown.push({ at: i, n: 1, u });
          pass(sp.fig, i);
          continue;
        }
        pass(u, i);
        i++;
        continue;
      }
      // (a heading goes only with the first words it heads, past its block's figures and charts, which wait)
      let j = i + 1;
      if (ctx.headOnly(u)) while (list[j] && list[j]!.from === u.from && ctx.waits(list[j]!)) j++;
      const w = list[j];
      if (ctx.headOnly(u) && !(w && ctx.texty(w) && !w.story && !ctx.carriesFig(w.el, 8) && w.from === u.from)) break;
      const passed = ctx.headOnly(u) ? list.slice(i + 1, j) : [];
      if (skipped.length + passed.length > BESIDE_SKIP) break;
      const pair = ctx.headOnly(u) ? [u, w!] : [u], end = ctx.headOnly(u) ? j : i;
      const els = (x: Unit): HTMLElement[] => [x.el, ...(x.tail ? [x.tail] : [])].map((e) => e.cloneNode(true) as HTMLElement);
      const qs = pair.flatMap(els);
      text.append(...qs);
      if (!over()) { passed.forEach((x, k) => pass(x, i + 1 + k)); i = end + 1; used = i; continue; }
      for (const q of qs) ctx.drop(q);
      // (a paragraph breaks between its sentences: the longest head that fits stays, two sentences or one long one, and the rest goes on; under its heading too. Or between its words, as a journal
      // breaks a paragraph at a figure's foot, where that keeps LINES_CHARS more of it beside the figure and leaves WIDOW_CHARS or ... (full text: docs/notes-lay-comments.md)
      const last = pair.at(-1)!, p0 = last.breaks ? last.el.firstElementChild as HTMLElement | null : null, text0 = p0?.textContent ?? '';
      // (in the room lifted words leave, the next heading and its key line may stand alone: the key line is its three lines of own words (owner, 25 Dec))
      const alone = (): void => {
        if (!text.parentElement?.parentElement?.getAttribute('data-lift') || !ctx.headOnly(u) || !u.el.querySelector('.line-say')) return;
        const hs = els(u);
        text.append(...hs);
        if (over()) for (const q of hs) ctx.drop(q); else used = i + 1;
      };
      if (!p0) { alone(); break; }
      const shell = (words: string, cont: boolean): HTMLElement => {
        const e = last.el.cloneNode(false) as HTMLElement, q = p0.cloneNode(false) as HTMLElement;
        q.textContent = words;
        e.append(q);
        if (cont) e.classList.add('cont');
        return e;
      };
      const before = pair.slice(0, -1).flatMap(els);
      text.append(...before);
      /** The most of `bits` (sentences or words) whose head fits beside the figure. */
      const most = (bits: string[]): number => {
        let lo = 0, hi = bits.length - 1;
        while (lo < hi) {
          const k = Math.ceil((lo + hi) / 2), h = shell(bits.slice(0, k).join(' '), ctx.classed(last.el, 'cont'));
          text.append(h);
          if (over()) hi = k - 1; else lo = k;
          ctx.drop(h);
        }
        return lo;
      };
      const minHead = ctx.headOnly(u) && o.rule?.twoLine !== false ? HEAD_CHARS : WIDOW_CHARS;
      const said = sentencesOf(text0), words = wordBits(text0);
      const s1 = said.length > 1 ? most(said) : 0;
      const bySaid = s1 >= 1 && !(s1 < 2 && said[0]!.length < minHead) && !(said.length - s1 < 2 && said.at(-1)!.length < WIDOW_CHARS);
      const w1 = most(words), wHead = words.slice(0, w1).join(' '), wTail = words.slice(w1).join(' ');
      const byWords = wHead.length > minHead && wTail.length >= WIDOW_CHARS && wHead.length >= (bySaid ? said.slice(0, s1).join(' ').length : 0) + LINES_CHARS;
      if (!bySaid && !byWords) { for (const q of before) ctx.drop(q); alone(); break; }
      if (o.rule && minHead < WIDOW_CHARS && (byWords ? wHead.length : said.slice(0, s1).join(' ').length) <= WIDOW_CHARS) o.rule.fired++;
      const [head, tail] = byWords ? [wHead, wTail] : [said.slice(0, s1).join(' '), said.slice(s1).join(' ')];
      text.append(shell(head, ctx.classed(last.el, 'cont')));
      passed.forEach((x, k) => pass(x, i + 1 + k));
      rest = { ...last, el: shell(tail, true), first: false, goesOn: true };
      used = end + 1;
      break;
    }
    if (!used) return null;
    // (only the figures passed before words that were laid wait: one passed with nothing laid after it keeps its place; a block taken apart and not reached is whole again)
    let kept = skipped.filter((_, k) => skippedAt[k]! < used);
    // (the charts that waited come up beside the figure, in their order, where the paper there is still free after the words: they printed right under the plate, the paper beside the
    // figure blank, hvpg p4, 15 Dec. The first that does not fit, or is not a chart that stands alone, stops it: nothing is put out of its order)
    while (kept.length) {
      const chart = ctx.loneChart(kept[0]!);
      if (!chart) break;
      const q = chart.cloneNode(true) as HTMLElement, tail = kept[0]!.tail?.cloneNode(true) as HTMLElement | undefined;
      text.append(q);
      if (tail) text.append(tail);
      if (over()) chartWidest(q, over);
      if (over()) { ctx.drop(q); if (tail) ctx.drop(tail); break; }
      kept = kept.slice(1);
    }
    for (const g of grown.reverse()) if (g.at >= used) list.splice(g.at, g.n, g.u);
    return { next: [...(rest ? [rest] : []), ...kept, ...list.slice(used)], all: own.length > 0 };
  };
  /** The one chart a unit holds and nothing else (a chart with its caption, however many wrappers it stands in), or null: what may be laid beside a plate's figure as the words are. */
  ctx.loneChart = (u: Unit): HTMLElement | null => {
    if (u.story || u.band || wideOf(u)) return null;
    const figs: HTMLElement[] = [];
    const find = (e: HTMLElement): void => { if (e.tagName.toLowerCase() === 'figure') figs.push(e); else ctx.kidsOf(e).forEach(find); };
    find(u.el);
    const f = figs.length === 1 && figs[0]!.matches('.pic') ? figs[0]! : null;
    return f && (f === u.el || (u.el.textContent ?? '').trim() === (f.textContent ?? '').trim()) ? f : null;
  };
  /** A block's story as the plate of its figure alone, its heading and words gone on ahead of it: no heading, no words of its own; the words after it fill beside it. */
  ctx.headless = (s: Story): Story => ({ ...s, head: [], line: null, eqs: null, after: [], paras: [], asks: [], lead: false });
  /** The units after the story being laid as a plate, in order (laySheet sets them), and what the plate laid took beside its figure (besideMore). */
  ctx.nextUnits = []; ctx.tookBeside = null;
  ctx.plateStep = (u: Unit, t: Try): Unit[] | null | 'end' => {
    const s = u.story!;
    let laid = ctx.tryPlate(s, t);
    // (a hero with no room for its full size here is a plate of the usual size rather than leave the sheet's foot blank)
    if (!laid && s.hero && !ctx.fresh()) laid = ctx.tryPlate({ ...s, hero: false }, t);
    // (under the cover, page 1's only band, a figure may be smaller still rather than print in a column: page 1 is never the cover alone; not a group, whose panels would be small)
    if (!laid && !s.group && ctx.fresh() && ctx.bandsOf(ctx.sheet).length) laid = ctx.tryPlate(s, t, COVER_FIG_SHARE);
    if (laid) {
      // (the plate's own leftovers taken into the stream beside it: what goes on is that stream)
      const took = ctx.tookBeside as Took;
      const rest = took?.all ? [] : restUnits(s, laid);
      // (the objectives under the opening plate when they fit there (tryPlate), else in the columns after what is left of block 1, ahead of the running order: never between block 1's
      // words and its sources (recompensation p1, "Sources: Baveno VIII 3.15" under "By the end you can", design lead's A4, 14 Dec))
      if (!ctx.aimsOut) {
        ctx.aimsOut = true;
        if (aims && aims.parentElement?.parentElement !== ctx.sheet && !aims.parentElement?.classList.contains('plate-text')) {
          const at = rest.findIndex((x) => ctx.classed(x.el, 'rail'));
          aims.classList.toggle('aims-side', false);
          rest.splice(at < 0 ? rest.length : at, 0, ctx.aimsUnit());
          ctx.aimsOff = !ctx.frontKept;
        }
      }
      return rest;
    }
    if (ctx.fresh()) { ctx.spilled += 1; return null; }
    // (a group of panels: its block's words go on here in the columns and its picture waits for the head of the next sheet (laySheet), so no sheet ends over blank paper for it)
    if (s.group) { ctx.spilled += 1; return null; }
    // (with room left, the block is set in the columns here, its figure at a column's width with its caption, rather than a sheet ended over blank paper; or the sheet ends, for this version)
    const spillOk = ctx.freeShare() > FREE_SHARE || (ctx.regionEmpty() && ctx.room() >= WORDS_MM);
    if (t.spill && spillOk) { ctx.spilled += 1; return null; }
    return 'end';
  };
}
