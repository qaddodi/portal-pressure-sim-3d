# share links keep the history

Logged: 22 Dec 2026 12:45 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (a) A model patient's link opened as "Custom", with no history, day or collaterals; a learner's own days and actions were lost the same way. (b) A talk had no link button. (c) Copy link only copied, and a shared picture had no way to send its link. His answer to the offer to fix the three: "sure fix".
**Fix:** (a) Root cause: a link carried the settings and the preset only. It now carries a course as well (the history, past day, each change and action with its day), done again when it opens (`share.ts courseOf`, `share-replay.ts`); History entries keep their settings and action for it. (b) A Copy link row in a talk's Settings. (c) One helper (`give-link.ts`): the share sheet on iPhone and iPad, the clipboard on a computer; after a capture on a phone the message's button sends the link.
**To test:** open Refractory ascites, turn on carvedilol, jump a month, Copy link, open it in a new tab: same name, Day, History lines. In a talk: gear, Copy link. On iPhone: Capture screen, then Copy link in the message.
**Could still be wrong:** a bleed still running replays from its start, not from the second it was copied. Not tried on a real iPhone or iPad.
