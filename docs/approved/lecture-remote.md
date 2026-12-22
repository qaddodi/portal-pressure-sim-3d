# Lecture remote: the iPhone runs a talk (approved 22 Dec 2026)

His pick of the mocks (`/mnt/project-files/lecture-mode-mocks-22dec/`), 22 Dec 2026: "Ok, I like B and the abiolity to point when i hold; assuming it works fast. let's do it".
It extends the 29 Nov "Presenter view only for Macs": the Mac's notes window stays, and an iPhone can now hold the notes as the talk's remote. Built in `src/ui/deck/remote/`;
test `tests/remote-lecture.test.ts`.

## Traits
- **Joining:** a Mac's title slide carries a small card, lower left: a code, "Run this talk from your iPhone", "Point the camera here." The card goes once a phone is in.
- **Big screen:** with a phone in, the bar's buttons leave the screen and the glass keeps only the colour key. The bar comes back if the phone is silent for 8 s.
- **Phone (layout B, dark):** "4 of 18 · On time" and the talk clock; the big screen's picture with "Hold to point"; the line to say; "Ask" when a question is asked aloud;
  "Next" and the next title; Slides and Black screen; Back and a wide Next ("Finish" at the end).
- **Hold to point:** a finger held on the picture (220 ms, or moved) puts the talk's spotlight at that place on the big screen; lifting puts it away. A held point that goes
  silent for 2 s is let go.
- **Tap to enlarge** (22 Dec, "like click on the card and make it bigger on the screen"): a finger let go at once enlarges the card under it, as the talk's card zoom does, a
  case or a check card too; the next tap anywhere on the picture puts it back. A card already too large to grow by a fifth stays as it is.
- **The picture** is sent when the screen comes to rest after a change, never while pointing or during a glide (it costs the Mac one draw and a read back).

## How they connect
- WebRTC, straight between the two. The PeerJS project's free service introduces them (the one off-origin address in the page's policy, `scripts/csp.mjs`); the two are
  encrypted end to end. There is no relay (the PeerJS project's relay hosts no longer exist, checked 22 Dec), so on Wi-Fi that keeps devices apart the computer joins the
  iPhone's hotspot. Unreached after 10 s, the phone says so and how. No relay: his pick, 22 Dec (card, "Hotspot only").
- The words on screen say "computer", not "Mac" (22 Dec).
- The code's key rides after the `#` of the address, which no server is sent. Each side proves it holds it, over the line, naming the line's own certificate
  (`remote-wire.ts` helloFrom): the service cannot pose as either.
- The first phone in keeps the talk while it is heard; a second scan of the projected code is told another phone has it. The code is on the screen for anyone to read
  until a phone joins.
