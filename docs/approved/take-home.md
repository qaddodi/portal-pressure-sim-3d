# Take-home code on the closing quick check (approved 22 Dec 2026)

Mohammad picked "Take-home code: the last slide's QR code opens the talk and its notes" from a list of ideas, and added: "also make the last question slide bigger (i was able to click
on it via remote, can't do it with normal, and it looked nice zoomed in, so make it default zoomed in)". Built in `src/ui/deck/take/`; test `tests/take-home.test.ts`.

## Traits
- **Enlarged by default:** on a computer or an iPad on its side the closing quick check stands up to 1.32 times its old size (about what a tap from the iPhone remote gave on a Mac);
  a shorter screen brings it down until it fits. A phone and an upright iPad are unchanged.
- **The code:** its own column at the card's right, black on white, "Take this talk home" and "Point your camera here for the talk and its notes." Not on your own talks (another device cannot open them), nor on a phone.
- **What it opens** (`?take=<id>`): a plain page with the talk's name and summary, "Open the talk" and "Lecture notes (PDF)" (the Print notes page, drawn on that phone). It never joins the iPhone remote.
