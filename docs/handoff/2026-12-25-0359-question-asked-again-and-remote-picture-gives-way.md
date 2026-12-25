# question asked again and remote picture gives way

Logged: 25 Dec 2026 3:59 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a reload or a link on a question slide landed on the answer. The phone remote cut a long question off below its words area.
He answered "Fix the small ones" (25 Dec).

**Fix:**
- Opening a talk at a slide went through the same landing as a jump back. It now asks the question again unless this tab has shown its answer (`src/ui/deck/answered.ts`).
  Jumps inside a running talk are as before (the 2 Dec rule). The before/after capture marks its slide answered, so it still photographs the slide.
- The remote's picture had a fixed 16:10 height and the words took what was left. The picture now shrinks first, down to two taps' height.
  Not changed: a phone held sideways, and a screen about 700 px tall or less with the longest words, can still scroll.

**To test:** `node --test tests/ask-navigation.test.ts`; open `?script=hvpg&slide=7` (the question), press Next, reload (the answer stays).

Also in this push, tests only: `ui-wallet-presenter` still listed the HVPG talk as it was before 23 and 24 Dec (red on the preview), and two cases in `remote-lecture` failed now and then (too short a wait; a "changed message" that sometimes was not changed).
