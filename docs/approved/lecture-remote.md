# Lecture remote: the iPhone runs a talk (approved 22 Dec 2026)

His pick of the mocks (`/mnt/project-files/lecture-mode-mocks-22dec/`), 22 Dec 2026: "Ok, I like B and the abiolity to point when i hold; assuming it works fast. let's do it".
It extends the 29 Nov "Presenter view only for Macs": the Mac's notes window stays, and an iPhone can now hold the notes as the talk's remote. Built in `src/ui/deck/remote/`;
test `tests/remote-lecture.test.ts`.

## Traits
- **Joining** (changed 22 Dec, his card "Code on request, lock first phone"): the code is never on the screen unasked. A Mac's title slide has a button, lower left, "Run from
  iPhone or iPad"; it (or the R key, on any slide) shows the card: a code, "Run this talk from your iPhone or iPad", "Point the camera here.", "Hide code". The card goes
  once a phone is in, when the talk moves on, on Esc, black screen or the slide list.
- **Big screen:** with a phone in, the bar's buttons leave the screen and the glass keeps only the colour key. The bar comes back if the phone is silent for 8 s.
- **Phone (layout B, dark):** "4 of 18 · On time" and the talk clock; the big screen's picture with "Hold to point"; the line to say; "Ask" when a question is asked aloud;
  "Next" and the next title; Find, Draw and Black screen; Back and a wide Next.
- **The picture's gestures** (22 Dec, he asked for the lot; the gestures are our choice): hold still (220 ms) and then move points, lifting puts the spotlight away; a tap
  enlarges the card there and the next puts it back; a drag moves the figure (at any zoom, never out of reach); two fingers dragged together turn it and a pinch zooms it (1 Jan 2027, as on the figure itself), in a talk too (his 4 Dec "the screen is the slide's" still holds for
  the computer's own mouse); "Reset view", Next or Back puts the slide's own view back. A held point silent for 2 s is let go.
- **Draw:** "Draw" under the picture gives the finger a pen in the laser's red (one finger only draws, nothing else happens) until "Done"; Erase, or moving on, clears it.
  An Apple Pencil draws without asking (it turns Draw on); after that fingers leave no ink, so a resting palm does nothing until "Done".
- **iPad and sideways screens** (22 Dec, he expects the remote to work there): held sideways the picture is on the left and the words and buttons beside it.
- **Tap to enlarge:** the talk's card zoom, a case or check card too. A card already too large to grow by a fifth stays as it is.
- **Play, pause, replay:** one button beside the picture's caption, only on a slide that has something to play: a time-lapse says Pause, Resume and then Replay;
  a procedure says what its card's round button says (Play, Next step, Replay).
- **Read a graph:** tap a graph's card to enlarge it, then hold and slide along it: a hairline, a dot on each line and the values, large, over the plot. Line graphs over
  time only (the time-lapse graphs and the procedure graph); on anything else the held finger points as before.
- **Questions from the room** (23 Dec, his pick "All three, Find first" of the mocks in `/mnt/project-files/stage-review-23dec/`; built to them, not yet seen by him):
  - **Find** (it was "Slides"): the slide list, with a field over it, typed or dictated. It is the computer's own Search (`remote-find.ts`), with only what answers on the figure:
    a treatment or change on this patient, another patient, a slide of this talk, a slide of another. The room keeps the slide it has until a row is tapped.
  - **An aside.** What is chosen opens as a slide of its own (`src/ui/deck/aside.ts`): a treatment as the patient of the slide on show, before and after, worked out by the engine on a copy.
    The phone shows the readings and a wide "Back to slide 5", which brings back that slide, its patient and its view. The clock and the pace never stop. Asides do not nest; Next goes on
    through another talk's slides. The computer's own Search does the same during a talk, and there Back, the count ("Slide 5") and Esc are the way back.
    A patient or a treatment is never put under a slide's own card. A choice that changes nothing says so.
  - **The slide's own controls** (None, Usual, Strong; a slider; hold to strain) stand under the picture on the slides that have them, and a question's answers stand with the words.
    The closing questions open and shut from the phone (Answer, Hide). They press the card's own controls (`remote-knobs.ts`), so they do what the big screen does.
  - **The last slide:** "Take questions" in place of Finish keeps the closing slide and its code on the screen and opens Find. "End talk" stands where Black screen was. Next never ends a talk from the phone.
- **Jump to a slide:** Find lists every slide with the last picture the big screen showed of it, for questions at the end. A slide not yet on screen has only its
  number and title (nothing is drawn ahead or downloaded for it).
- **Talk timer:** the clock at the top takes a time (5 to 60 min); the page flashes when it comes. An iPhone web page cannot vibrate.
- **The words come first** (25 Dec, from his "Fix the small ones"): where the line, the question and the slide's controls do not fit, the picture shrinks, down to two taps' height.
- **The picture** (23 Dec: "maybe less quality, to make it faster"; he does not read the figure on the phone). The phone draws no figure. While the big screen moves it gets a small
  picture (480 px wide, quality 0.5, at most ten a second, the figure's own labels left out): a copy of the frame the computer has just drawn, so nothing is drawn twice
  (`remote-live.ts`). The next one waits until the phone has shown the last. The sharp picture (1200 px) follows once the screen rests. Neither is sent while a finger points.
- **The pointer** (23 Dec: "a little small. Maybe make it bigger"): the lit window is 24% of the screen's height across (it was 14%), with a ring twice as thick; the L key's is the same one.

## How they connect
- **Nothing leaves before it is asked for** (25 Dec, the Privacy page says so): the computer goes to the service only once the code has been asked for in that tab (the button or R).
  From then on it stays there while a talk or a phone is up, also after a reload, so a phone that dropped comes back as before. A try that fails is made again after 3 s,
  then 6, 12 and 15 s.
- A connection that has not proved it holds the code within 10 s is closed, and at most four are waited on at once (25 Dec).
- WebRTC, straight between the two. The PeerJS project's free service introduces them (the one off-origin address in the page's policy, `scripts/csp.mjs`); the two are
  encrypted end to end. There is no relay (the PeerJS project's relay hosts no longer exist, checked 22 Dec), so on Wi-Fi that keeps devices apart the computer joins the
  iPhone's hotspot. Unreached after 10 s, the phone says so and how. No relay: his pick, 22 Dec (card, "Hotspot only").
- The words on screen say "computer", not "Mac" (22 Dec).
- The code's key rides after the `#` of the address, which no server is sent. Each side proves it holds it, over the line, naming the line's own certificate
  (`remote-wire.ts` helloFrom): the service cannot pose as either.
- The service is needed only to meet. If it drops during a talk the line between the two stays up, and each side goes back to the service quietly (`remote-place.ts`).
- **Removing a phone** (25 Dec, mock A, `/mnt/project-files/phone-lock-mock-25dec/`): the first phone in keeps the talk, however long it is silent and over a reload of the
  computer's page, until **Remove phone**. R with a phone in shows "An iPhone is running this talk", the time it joined, Remove phone and Hide. With the phone off the line, R shows the
  code (that phone can scan it again) with the same Remove phone. Removing gives the code a new key at once; the removed phone says "This phone was removed", also if it slept through it.
  Any other phone is told to use Remove phone, and stops asking.
