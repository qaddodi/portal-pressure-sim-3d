// The proof's figures, back on the talk's asks. The notes page walks a talk's figures in parts (the Mac-size ones, then the wide ones, notes-page.ts), and the frame numbers each figure
// from 0 inside its part; a message is kept with the part it came in (`part`: how many parts had said done before it). notes-page.ts maps them back with `part[j].i`; this does the same,
// so a picture is never filed under another ask's block (ascites and circulation, 17 Dec 2026: a wide talk's pictures stood under other slides' captions).
/** `seq`: [{ part, i, svg }] in arrival order; `parts`: the asks of each part ([{ block }]). Returns { block: svg } for the pictures that were drawn. */
export function placeShots(seq, parts) {
  const got = {};
  for (const x of seq) {
    const block = x.block ?? parts[x.part]?.[x.i]?.block;
    if (block != null && x.svg) got[block] = x.svg;
  }
  return got;
}
