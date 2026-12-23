# Lecture room: larger small words, a key with its numbers, and the blood named on First pass

Logged: 23 Dec 2026 6:04 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** From the back of a lecture room the names on the figure (12 to 14 px on a 1920 x 1080 projector, where they stopped growing at a 900 px screen) and the small words of
the cards could not be read, the pressure key was a 68 px bar with only its two end numbers, and the First pass slides told raw blood from arterial blood by colour alone.
Owner, 23 Dec: "Lecture room: all 4 except the bar under lining the arrows".

**Fix:** Three changes; the bar under a table's red arrows is not built.
1. On a landscape screen taller than 900 points the figure's names and the cards' small words grow with the screen (`roomK` in `src/scene/labels/type.ts`, `--room` in
   `app-01-chrome.css`): names 14 to 20 px at 1080. Phones, upright tablets and laptops do not change; there is no setting. Where a larger word would leave out a number, that
   slide's names all keep the laptop's size (`src/scene/labels/room-size.ts`), as do a tile row's cut-offs (`.pzb-plain`). The words inside charts stay at 16 px: at 19 some
   charts dropped point names. The Sinusoid's names grow by the same factor (`SinusoidCaptions.tsx`).
2. The lens key is a bar 9 em long (it was 4) with its scale numbers under it (`RuledBar`). The two-line key on phones is as it was.
3. First pass names the blood in the vessels a slide leaves unnamed: Raw, Clear, Arterial, Systemic, each stream that is a quarter or more of that vessel's blood; only the
   artery itself says Hepatic artery (`src/scene/labels/streams.ts`).
4. Found on the way: in the key row of the ascites chart the colour strokes crossed their own words, and "0 L" stood on the axis's "4" (`course-frame.ts`; `tests/course-end-values.test.ts`).
Rules: `docs/approved/type.md` (A lecture room), `lens-key.md`, `key-station-labels.md`.

**To test:** `node --test tests/labels-style.test.ts tests/labels-routes.test.ts tests/key-one-model.test.ts tests/course-end-values.test.ts`.
On a projector or an external display at 1920 x 1080: Hepatic encephalopathy, the First pass slides; HVPG, any slide with the pressure key. On the iPhone nothing should look different but the First pass names.

**Could still be wrong:** Seen in a software-drawn browser at 1920 x 1080 only, not on a real projector. Chart words, the HVPG monitor, the Doppler screen and the six-ladder panels keep their sizes.
A few names are shortened (RHV, LRV) or an organ's name is left out where the larger words need the room. Not changed, found on the way: the collateral route names at Labels "All"
in free play are placed but have no element to draw them (`ROUTE_STATIONS`, `LabelLayer.tsx`).
