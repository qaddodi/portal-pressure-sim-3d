# Lecture room: Schistosomiasis keeps its portal venule reading

Logged: 23 Dec 2026 7:09 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** At 1920 x 1080, Sites and causes slide 5 (Schistosomiasis) lost "Portal venule 13.5 mmHg above healthy" to the larger lecture-room words of 633255fd. The server gate also went
red on two tests that read the cards' CSS as text and did not know the new sizes (`ui-text-deck`, `sites-tidy-36b7deac`).

**Fix:** Root cause: `keepReadings` tried the names at the laptop's size while the slide's callout ("Resistance") still stood at the larger one, saw no gain, and kept the larger words. The
Lobule now says when a callout stands beside its names (`walled`), and a reading lost beside one takes names and callout back together (`src/scene/labels/room-size.ts`).
The two tests now accept a full size plus a share of `--room`, and check that `--room` is never negative.

**To test:** `node --test tests/labels-style.test.ts tests/ui-text-deck.test.ts tests/sites-tidy-36b7deac.test.ts`. On an external display at 1920 x 1080: Sites and causes, slide 5.

**Could still be wrong:** Outflow slide 7 still loses its Lower IVC number to the longer key. Seen in a software-drawn browser only.
