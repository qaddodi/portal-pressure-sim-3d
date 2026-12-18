# wedge-tenths-neighbour-figure

Logged: 18 Dec 2026 10:39 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after d82e96a44 the HVPG "wedge in cirrhosis" page printed WHVP 18.1, but the next figure (Fig 5) printed the same reading as WHVP 18 (Lobule: 10.8 then 11). Coordinator ruling: the same reading never prints two ways on a page.
**Fix:** the slide before and after a slide whose line sets WHVP beside Sinusoids (`nearPair`, figures/in-app.ts) keeps WHVP to a tenth in its figure names (`paperWedge`, `tenthsNames(…, true)`, figures/svg.ts). Set per figure by the notes walk and cleared when it ends. Every other pressure stays whole. Adjacency is the rule, not a patient match: both talks' neighbours show the same reading today; a talk that puts a different patient beside a pair slide would print that WHVP to a tenth too.
**To test:** HVPG notes page 3 (Fig 4 and Fig 5) and Lobule page 8 (Fig 16 and Fig 17): WHVP reads 18.1 / 10.8 in both figures of each. `node --test tests/paper-stations.test.ts`.
