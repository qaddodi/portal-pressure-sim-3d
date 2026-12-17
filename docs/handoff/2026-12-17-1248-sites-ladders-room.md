# Sites 11: the six ladders take the freed room, new title

Logged: 17 Dec 2026 12:48 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Sites slide 11 had a two-line "Read each ladder..." sentence over the six graphs and the title "Telling the six sites apart" (his words: "a poor choice of words"; "give all the graphs more room"). Removing the words alone only shortened the card: the charts stay at their own height formula (62 % of width), so the card hugged them and the freed 60 to 90 px stood empty.
**Fix:** the sentence is gone (its teaching point, "the biggest drop marks the resistance", now opens the notes; the "wedged and free" point was already in them and in the question's answer), the title is "Six sites of portal hypertension". `fitLadderRoom` gets a grow (`--lad-grow`, `ladderGrow`): a ladders card with no words line above hands the card's spare height to the charts, at most 30 % taller, split over the rows, measured at no grow so a pass is idempotent. Other ladder slides keep their line and are unchanged. A phone draws one-line strips, which stay as they are; its card is shorter.
**To test:** Sites talk, slide 11 on a Mac and a short Mac window: the six graphs are taller and fill the card; `node --test tests/ladders-room-cut.test.ts`. Pictures: /mnt/project-files/sites-ladders-17dec/.
