# living donor graft screens

Logged: 31 Dec 2026 3:32 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the app had no way to show what a small living-donor graft does in a recipient with portal hypertension, or what lowers the flow into it. He picked layout A (docs/approved/liver-graft.md).
**Fix:** the engine pin moves to 82df2fe (the liver has a size; no recorded number moves). Treat has Living-donor transplant, Splenic artery ligation and Hemiportocaval shunt; the graft has a card, and Tests has a
Graft tab (Now, Options, How much liver). The four lines are facts; graft-to-spleen is 0.70 and the recipient starts at 70 kg, his two cards of 31 Dec.
Also: an action card's line of words no longer shrinks under its sliders on a screen too short for the card (seen on a sideways iPhone).
**To test:** `node --test tests/graft.test.ts`. Load Decompensated cirrhosis, Treat > Procedures > Living-donor transplant, then Tests > Graft; tap a row of Options.
