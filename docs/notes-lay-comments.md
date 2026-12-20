# Long comments moved out of the notes page maker

The composer of `src/ui/deck/notes-pages.ts` was split into `notes-lay-*.ts` on 20 Dec 2026 (review J-2). The comment rule allows two lines; where a comment ran longer, its two-line form is in the code and the full text is here, under the code line it stood above.

### notes-lay-base.ts: above `export interface Columns<U> {`

The column a unit is put in: put it, take it back, ask whether the column now runs over, whether it holds nothing, and move on to the next column. `split`, for a unit that may break (a paragraph of background), puts the longest head of it that fits in the column and returns the rest, or returns null when no head fits; `alone` asks it of a unit taller than a whole column on its own (a block's top with a tall chart), which then breaks between its parts rather than run off the page.

### notes-lay-base.ts: above `export function pack<U>(units: readonly U[], cols: Columns<U>): void {`

Fills the columns in order. A unit that runs over a column that already holds something breaks there if it may (its head stays, the rest starts the next column) or else goes whole to the next column; one too tall for its empty column breaks between its parts (a block's top: its words in this column, its chart in the next), or, with no parts, waits for a whole column (under the cover band) or stands alone in its own column (it is never dropped and never loops).

### notes-lay-base.ts: above `cols.undo(u);`

(taller than its empty column: it breaks between its parts if it has parts (a block's words here, its chart heading the next column), so a column under the cover band is never left empty for a block that will not fit it whole (his Carvedilol print, 1 Dec: page 1 was the cover alone); a unit with no parts waits for a whole column, or, taller than a whole column, stands alone. Nothing is dropped and nothing loops.)

### notes-lay-base.ts: above `export interface Unit {`

One piece of the notes: the element to place, and the section it came from (its fragment carries that section's classes, so it is styled as before). A block with a wrap figure (notes-wrap.ts) is a story: its plate goes across the sheet and the rest of it fills the columns under it; `fallback` is the pieces it is made of, for the one case no sheet can take its plate. `goesOn` marks the rest of a unit broken between columns, so the two halves can be joined again when the columns are balanced.

### notes-lay-base.ts: above `if (c.matches('div.top')) {`

(a slide of several pictures: each picture is its own unit; the background: each paragraph is) (a block's top: its kicker, title and key line together, then the figure, what is on screen and the chart each a piece of their own, so a figure or a chart too tall for what is left of a column waits for the next column's head while the words after it fill this one, as a journal places figures: notes critique 13 Dec, rec 1c)

### notes-lay-base.ts: above `const groups0 = head <= 0 ? [kids] : [kids.slice(0, head + 1), ...kids`

(the heading keeps the first thing it heads (the figure, the case or the chart) in its unit: a title and key line were their own unit, so they stood at a column's foot with what they head opening the next column or the next page (Sites 4 and 5, 14 Dec: "Schistosomiasis" at a page's foot, its patient overleaf). The unit breaks only where split allows, never leaving the heading bare) (a picture set across both columns, a wide algorithm or a summary table, takes its heading into its band (wideOf): set apart, the heading stood alone at a column's head with the rest of the sheet blank and the table overleaf (Sites 9, 14 Dec))

### notes-lay-base.ts: above `export const panoramaOf = (u: Unit): HTMLElement | null => {`

A block's figure that was drawn in the wide frame (notes-wrap.ts WIDE_MARK) and met in the stream of units, not as its block's plate (the plate did not fit where the block came, so its words ran on and its figure heads the sheet after): across both columns, as a hero is, never squeezed into one. Not `wideOf`: a table too wide for a column takes the words of its block after it and lets only review questions run ahead of it, where the words of a panorama's block run ahead under its heading as they do beside a plate (headAhead).

### notes-lay-base.ts: above `export interface SheetMarks {`

How a laid sheet is judged (lower is better): the share of its page left empty (columns short of their region, paper beside a figure its words did not reach, paper under its last row), and a little for each figure set smaller than the sheet would give it, a block set in the columns for want of room for its plate, a section's title left at a sheet's foot without its words, and a chart left to open the next sheet alone before a plate.

### notes-lay-base.ts: above `export function growNarrowIn(sheet: HTMLElement, colW: number, grew: (`

A figure set narrower than its column while the column was laid (fitHere, footFig, elastic, lone: each sets the width that fitted the room it had then) is grown back once its sheet is laid, and again once every sheet is finished, to the widest width up to the column's (`colW`, mm) that keeps its column whole, the sheet no taller and its foot where it stands (owner, 16 Dec, ten-years Letter p8 Fig. 17 at 55% of its column: "wtf empty. bigger figure"). What came after it in the column, or a later pass (notes-end.ts), may have left room it never got back. Stepped down from the column's width, not halved: a figure's words and the lines after it break at its width, so a wider one can come out shorter. `grew` hears each figure grown.

### notes-lay-core.ts: above `if (ctx.kept > 0 && o.head) {`

(the running head, from page 2: "Lecture notes · the talk's title" at the left, the part of the talk the sheet opens in at the right, so a reader knows where they are; page 1 opens with the title) (a talk whose first part is named as the talk is would print its title twice across the head: the right is then left empty. The left is the same on every sheet: it read "Lecture notes" alone on the sheets of such a part and "Lecture notes · the title" after them (The portal circulation pp. 2 to 4, review item 20, 14 Dec))

### notes-lay-split.ts: above `/** A block's top that is its heading alone (its small line, title and`

A paragraph of background breaks between sentences, as a journal column breaks it: the longest run of its sentences that fits stays (put), the rest is returned, or null when no head fits. A unit taller than a whole column on its own (`alone`), or a block's top that runs over a column which holds something, breaks between its parts instead: its title and key line here, its picture heading the next column. A question never breaks from its answer, nor a chart or a figure from its caption.

### notes-lay-fit.ts: above `ctx.flow = function flow(unit: Unit, wait: boolean): 'ok' | Unit {`

Puts a unit in the columns from where they have reached. 'ok' when it is laid (or waits, a chart, for the next column's head); otherwise what is left of it when the region's last column is reached (the unit itself, or the rest of a paragraph broken there). A unit that runs over a column which holds something breaks there if it may (its head stays) or goes whole to the next column; one too tall for its empty column breaks between its parts, or waits for a whole column (under a band), or stands alone in its own column: nothing is dropped and nothing loops.

### notes-lay-fit.ts: above `while (ctx.held.length && !ctx.early.has(ctx.held[0]!) && ctx.held[0]!`

(nothing of another block goes ahead of a chart that waits: the chart heads the next column first, so it never prints after the next block's heading (Varices 8, 13 Dec)) (a section ends while its figure waits for the next column: the figure is set smaller here, to the room its section leaves, while its names stay at NAME_FLOOR_PT or more (design lead's ruling, 14 Dec pm: the waiting figure shrinks to its floor; one that cannot fit even there waits, as before)) (one set to wait for the head of the next column while the words fill this one (balance's `defer`) lets them by)

### notes-lay-fit.ts: above `const front = ctx.classed(unit.el, 'aims') || ctx.classed(unit.el, 'ra`

(but text never waits for a figure (design lead, 15 Dec, the journal float rule): where the region has a next column, the chart that waits will head it, so the next block's heading and words fill the foot of this one first rather than leave it blank (Mohammad, 16 Dec, tips-doppler p5 and Ascites p1: "empty!!!!!"; the model's Letter column feet, 16 Dec: 61 of the 250 short columns stood over a chart that waited while the next block could not go ahead of it). Its own figures wait behind the chart, in order. At a region's last column the chart still heads the next sheet before anything of another block.) (the front matter never runs ahead: the objectives and the running order follow all of block 1, its waiting figure and its sources too (design lead's A4, 14 Dec), core 12 review 17 Dec)

### notes-lay-plate.ts: above `ctx.heroOff = false;`

A story's plate on this sheet: under what the current region holds (balanced) or across its empty head, its figure as large as the room left allows (times the version's scale) and no smaller than `least` of that, its words filled beside the figure; the units that go on under it, or null (the sheet as it was) when it does not fit. A plate alternates sides, the opening one at the left for its initial; a block of few words, or one whose view was printed before, is a column plate (half the width), its words and chart down the other column.

### notes-lay-plate.ts: above `if (atFoot && (ctx.regionEmpty() || ctx.kidsOf(ctx.sheet).some((k) => `

(`atFoot`: a figure with no words of its own (headless) set at the sheet's foot, under the region that holds the words before it, which go on filling that region over it (the journal's float at a page's foot): set under its words, between two regions, the words after it could not fill the room left under it, a question too tall for it, and the sheet's foot stood blank, where-resistance pp. 2 to 6, 15 Dec. One a sheet, and only under words)

### notes-lay-plate.ts: above `if (!atFoot && !ctx.regionEmpty() && !ctx.balance()) return null;`

(a region that cannot end level keeps the plate off this sheet: what it holds is never floated past the plate's heading, where it would read as the next block's (Varices 8, 13 Dec)) (never over a chart alone in its column beside an empty one: the block goes on in the empty column instead, its heading and words beside the chart (design lead ruling, 14 Dec pm, the item 32 rule; the fill measurement found 8 such columns), in a version that sets a block in the columns, and the sheet's judge picks)

### notes-lay-plate.ts: above `const ext = Math.max(0, ...rows), minW = big ? 0 : Math.max(s.floorW, `

(the plate rule's least height (design lead, 14 Dec, items 13 and 31; plateHolds): a figure beside words no narrower than its names allow at 6.5 pt, nor than leaves its words a line of 112 mm at its widest. It replaces the shares a figure was shrunk to (60%, 40% under the cover); a version's smaller scale never takes a figure under it. Where even the largest size cannot keep it, the block is set in the columns, its figure a column wide)

### notes-lay-plate.ts: above `const wide = (h: number): boolean => !s.group || (floorH > 0 && h >= f`

(the panels of a group are never printed under PANEL_MIN_SHARE of the measure, except on a bare sheet, where nothing larger can be had) (on a bare sheet the largest size stands even when its panels come under the least, nothing larger being had; a smaller one never does: the figure is not shrunk there to keep the block's words on the sheet, which printed Circulation's five panels as thumbnails)

### notes-lay-plate.ts: above `const real = ctx.mm(readMetric(els.body.firstElementChild as HTMLEleme`

(the figure stands in its plate out of the flow (position: absolute), so the plate is as tall as its plan, which sized the legend from its letters: a group's legend, its panel row and its scale and artery keys ran past the plan, and past the page's foot, unseen by every measure (gastric-varices Figs 7 and 8, 14 Dec pm). The figure as printed is measured, and where it runs past the plan the plan is made again with its legend as tall as it prints)

### notes-lay-plate.ts: above `if (!ctx.aimsOut && aims && ctx.kept === 0 && !beside && stage !== 3 &`

(page 1's objectives a band across the sheet under the opening plate (his pick on the outside reviews, 13 Dec, "Figure first"; the samples' band, 14 Dec), counted in the room the columns keep, so the figure is sized with them on the sheet; the running order that found no room beside the figure joins the band, at its right, rather than go on alone overleaf) (under the plate the objectives stood between block 1's words beside it and the rest of them, its sources, in the columns under the band (design lead's A4, 14 Dec): the band takes them only where all of block 1 stands beside the figure, else they follow block 1 in the columns (plateStep); `loose`, where no size keeps both on page 1, the band as before)

### notes-lay-plate.ts: above `const waitsOnly = rest.length > 0 && !(!ctx.aimsOut && ctx.kept === 0)`

(all of the block beside its figure: the words after it go on there, a whole unit at a time, while they fit (design lead, 15 Dec: text never waits for a figure; the paper beside a figure whose own words ended stood blank, 3 to 15% of the page on the 8 talks)) (and where what is left of the block is its figures and charts alone, which wait under the plate: the words after them come up beside the figure, and the stream after the plate starts with them (circulation p3, 15 Dec: the profile left under its plate, the paper beside the figure half blank))

### notes-lay-plate.ts: above `const opening = !ctx.aimsOut && ctx.kept === 0;`

(a hero keeps the largest size that fits: the rest of its block goes on in the columns, on the next sheet if need be) (the opening figure, under the cover, is as large as leaves page 1 its objectives (his pick: they follow Fig. 1 on page 1), not set smaller to keep its readings and chart there: page 1 opens on a large figure (owner, 13 Dec: "I like big figures where there is enough space"), they go on in the columns under it)

### notes-lay-plate.ts: above `const front = (a: { plate: HTMLElement; rest: HTMLElement[] }): boolea`

(the front matter on page 1: the objectives in the band under the opening figure, and the running order beside the figure or in the band, so neither opens page 2 nor stands after block 1's words (design lead's A4, 14 Dec: "In this chapter" on page 2 in meso-rex, cause-treated, gastric-varices and five more)) (where block 1 is too long to stand beside the figure, the size at which what is left of it, then the objectives and the running order, all fit the columns under it) (and the talk's opening words start on page 1, its initial with them: beside the figure, or LEAD_LINES lines of them in the columns under it (L7, design lead 15 Dec: the drop cap missing on the opening page of five talks; a group across the page and the objectives under it took all of page 1, the opening paragraph went overleaf))

### notes-lay-plate.ts: above `const floorFig = s.floorW > 0 ? s.floorW / s.aspect : 0;`

(the opening is tried in four stages: first for the size that keeps block 1 whole and the front matter after it on page 1; failing that, the band under the figure takes the objectives and the running order beside them; failing that, the objectives alone, the figure down to its names' floor (design lead, 14 Dec pm: never a fixed share; the running order then opens page 2); failing that, the objectives at the head of the words beside the figure)

### notes-lay-plate.ts: above `ctx.wideStep = (u: Unit): 'ok' | 'end' | null => {`

A wide algorithm on this sheet: the columns above it balanced (they end level, as above a plate), the chart in a band across both at its natural size, a new region under it for what follows. 'ok' when it is laid, 'end' when the room left cannot hold it (it opens the next sheet), null when it is taller than a whole sheet or the columns above cannot be balanced: it then goes in a column as any chart does (its words at a column's size).

### notes-lay-plate.ts: above `ctx.besideMore = (text: HTMLElement, over: () => boolean, own: readonl`

Lays the units after a plate's block (nextUnits) in the words' box beside its figure, in order, while the box stays within the figure's height (`over`): words only, a heading only with the first words it heads, a paragraph that does not fit whole broken between its sentences there, its rest going on in the columns (design lead, 15 Dec: text never waits for a figure; the paper beside a figure whose own words ended stood blank, 3 to 15% of the page on the 8 talks). A figure, a chart or a table met on the way waits (BESIDE_SKIP of them), and so does the figure of a block set as a plate: its heading and words run on beside this figure and its figure follows right under it, a plate of its own, with the words after it beside it (the journal flow: one stream of words through the frames, the figures floats; a block's plate that came next stopped the words, and the paper beside a short block's figure stood blank, circulation p2, 15 Dec). The stream that goes on after the plate in place of `own` (the plate's own figures left to wait) and nextUnits, or null when nothing was laid.

### notes-lay-plate.ts: above `const last = pair.at(-1)!, p0 = last.breaks ? last.el.firstElementChil`

(a paragraph breaks between its sentences: the longest head that fits stays, two sentences or one long one, and the rest goes on; under its heading too. Or between its words, as a journal breaks a paragraph at a figure's foot, where that keeps LINES_CHARS more of it beside the figure and leaves WIDOW_CHARS or more of it on each side (the rule the columns break by, design lead 14 Dec pm): beside a figure a long sentence that did not fit left the paper beside it blank)

### notes-lay-grow.ts: above `ctx.growTall = (): boolean => {`

A column that ends with a blank over HOLE_MM gets its charts set taller (owner, 15 Dec: "if gaps are big make the figure bigger to fill"): a chart in a column is as wide as the column, so the way to a bigger one is the same chart drawn taller at its own layout width, its words kept (notes-charts.ts `data-tall`). The last chart of the column first, the tallest drawing that leaves the column whole. A chart that is not in a column of its own (a plate's, a strip across the page) stays as drawn.

### notes-lay-sheet.ts: above `const lead = ks.slice(0, at);`

(its heading parts, then what is on screen when that is words alone (a case): the case runs ahead under its heading too, the figure after it waits (15 Dec, text never waits)) (and any words of the top between them, an equation among them (hvpg 12, 15 Dec: "PPG = P portal vein − P IVC" under the key line kept the block's words from running on, and the column beside them stood three quarters blank))

### notes-lay-sheet.ts: above `if (r === x && (queue[0]?.story || (queue[0]?.band && ctx.blockOf(queu`

(before a block set as a plate, a chart that finds no room left waits for the next sheet's head as a group's picture does, and the block's heading and words run on here ahead of it, its figure behind it (text never waits for a figure, design lead 15 Dec: a chart too tall for the room under a group left 52 mm blank, Ascites 5, lobule 2)) (and before the next block's group picture, which waits or is laid in turn: stiffness p3, the elastography trace and the lobule group both too tall for the 76 mm left)

### notes-lay-sheet.ts: above `if (floated.length && ctx.blockOf(u) !== ctx.blockOf(floated[0]!)) {`

(nothing of another block prints ahead of a group's picture that waits for the next sheet: the next section's heading and words printed before the figure of the section above it (Sites 8 and 9, 14 Dec: "Where does the pressure fall?" on page 6, the right-heart-failure figure and its profile at the head of page 7). The sheet ends; the picture opens the next) (design lead ruling A, 14 Dec pm: the picture is first set under its block's words here, as small as its names allow; where it still cannot fit, the next block's words run ahead of it, words only and within the part, its heading with them and its figure behind the picture; past the talk's wide table, the review questions do (ruling C))

### notes-lay-sheet.ts: above `if (!u.story && u.el.matches('div.top.cont') && !ctx.kidsOf(u.el).some`

(and a picture with no heading of its own (its block's heading printed before, a group or a chart that goes on from it) waits behind the picture in its order, so the words after it run on here (core 12 review, 17 Dec, kind C: stiffness p3, the elastography trace and then the lobule group, both too tall for the 76 mm under Fig. 3, held the case and the words after them overleaf))

### notes-lay-sheet.ts: above `if (r === 'end') {`

(text never waits for a figure (design lead, 15 Dec, the journal float rule: 90% of the short columns on the 8 talks were a sheet ended before a figure, a case or a table that did not fit the room left): the block's heading and words go on here in the columns, its figure opens the next sheet as a band across it at its full size, and the words after it run on (the waiting picture above)

### notes-lay-sheet.ts: above `const moved = t.spill && !u.later && !ctx.regionEmpty() ? ctx.besideFi`

(a block whose table or wide picture would stand under columns that cannot end level (a chart alone in one, paper beside it) opens in the column beside instead: its heading and words go on there and the table follows them, in the first band across both columns (Ascites 6, Table 1 under a profile alone in its column, a quarter of the page blank, review item 32, 14 Dec). Only in a version that sets a block in the columns; the sheet's judge picks between them, as a plate's does (tryPlate)) (never a panorama: it is its block's picture and heads the sheet it comes to, the words after it under it, not the other way round)

### notes-lay-sheet.ts: above `const late = t.spill && !u.later && ctx.regionEmpty() && !ctx.fresh() `

(and where the region the table would open is empty (under a band, a chart across the page): its block's heading and words fill it, the table heads the next sheet, as a plate's words run on past its figure (core 12 review, 17 Dec, kind C: carvedilol p10 and ascites p8, the summary's table with no room under the chart across the page, the sheet ended over 66 to 89 mm of blank paper))

### notes-lay-sheet.ts: above `const prev = ctx.col.previousElementSibling as HTMLElement | null, min`

(where this column holds only the charts that waited for its head, the words that run ahead fill the column before it first, under the words above them, as they would have run on past the waiting chart (runAhead) (core 12 review, 17 Dec, kind C: next-bleed p8, 102 mm blank under the summary's words, the endoscopic view at the head of the column beside, the review questions after it and the table overleaf))

### notes-lay-sheet.ts: above `let j = 1;`

(words of the block come next: its background, its question, or what is on screen (a case is words): the journal rule, a figure that does not fit the rest of the column goes to the next column's head and these words fill the room under its heading (his ask, 14 Dec pm: half-empty columns before a figure that did not fit, dozens of pages)) (and past the block's chart or figure that follows: the heading's figure waits for the next column's head with the chart behind it, in their order, and the words fill under the heading (design lead ruling B, 14 Dec pm: a figure too tall for the foot, then a chart, left the foot blank, next-bleed p5))

### notes-lay-sheet.ts: above `const w2 = queue[1];`

(a figure or chart taller than any column left on the sheet waits for the next sheet's head, and what follows runs on here ahead of it: the next block's heading and words, its own figure behind it, so figures keep their order (the journal float rule: text never waits for a figure, design lead 15 Dec; a chart too tall for the region under a group left it blank, 52 mm, Ascites 5, lobule 2)) (in an empty region, first set smaller in its first column, down to its names' floor, where that fills the region instead (elastic, design lead rule 3): a chart a few millimetres too tall for the room under a group left all of it blank, outflow 7)

### notes-lay-sheet.ts: above `const own = !!w2 && !w2.story && ctx.blockOf(w2) === ctx.blockOf(u) &&`

(its own block's words too, a case or a paragraph, never its Sources line: a figure or chart too tall for the room left under a plate heads the next sheet and the words after it fill this one, as a journal's words run on past a figure set overleaf (core 12 review, 17 Dec, kind C: stiffness p3, 79 mm blank under Fig. 3 while the elastography trace waited with the case after it))

### notes-lay-sheet.ts: above `if (!queue.length && floated[0] && ctx.underWords(floated[0], t)) {`

(a figure next in line, too tall for the room left at the sheet's foot, is set smaller there, down to FOOT_FIG_MIN of a column's width, rather than leave that room blank and open the next sheet: the room is blank paper otherwise (owner, 13 Dec: "still some wasted space")) (the notes end while a group's picture waits: it is set under its words here when it fits, ruling A)

### notes-lay-sheet.ts: above `const none = ctx.laidPlates === 0 && !ctx.bandsOf(ctx.sheet).some((b) `

(whether the sheet holds anything of `q`: a plate, or a unit in its columns. Not read from what is left: a chart that waited heads what is left, the same unit `q` began with, and what is left can be as long as `q` was, so a sheet of two plates passed for empty and its blocks printed again on the next sheet, 13 Dec) (a band across the sheet is laid too: a wide table that fills a sheet on its own was taken for nothing laid, and put again in a column, cut off at its foot (model, gastric-varices on the iPhone sheet, 15 Dec))

### notes-lay-sheet.ts: above `ctx.underWords`

(the words that come next in line, `after`, fill beside it where it leaves a measure (besideMore, tookBeside): text never waits for a figure, and a group set under its words stood in the middle of the page with paper both sides, where-resistance pp. 3 to 6, 15 Dec)

### notes-lay-sheet.ts: above `ctx.ahead`

(across a part's heading too, the heading never apart from that part's first words (headAhead): text never waits for a figure, design lead, 15 Dec)

### notes-lay-split.ts: above `ctx.headOnly`

** A paragraph of background breaks between sentences, as a journal column breaks it: the longest run of its sentences that fits stays (put), the rest is returned, or null when no head fits. A * unit taller than a whole column on its own (`alone`), or a block's top that runs over a column which holds something, breaks ... (full text: docs/notes-lay-comments.md) */
