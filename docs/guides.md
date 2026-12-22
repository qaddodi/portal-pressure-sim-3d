# Tester guides (batch B15)

Two PDFs for the beta testers of the 3D app, served under stable names that testers get as links:

- `/guides/beta-start-guide.pdf` (Letter, 2 pages) and `/guides/beta-start-guide-iphone.pdf` (iPhone, 6 pages), and the same under `/preview/guides/`.
- Their source is `public/guides/` (Vite copies `public/` into the build). The offline worker does not hold them (`scripts/pwa.mjs`: two 2.6 MB files testers open from a link).

> **Since 28 Nov 2026 `scripts/copy-guides.py` is retired** (`docs/retired-copy-scripts.md`). The two PDFs in `public/guides/` are this repo's own
> and are changed directly; the words they must carry are in `tests/fixtures/guides-edits.json` (moved from `scripts/`), which `tests/guides.test.ts` reads. Since 1 Dec both guides name the Tests tabs alike, with the app's own labels (`src/ui/tests/panes.ts` SHORT: Pressure, IR, Doppler, Endoscopy, Ascites,
> FibroScan, Readouts and Trials); the iPhone guide said Scope and Fibro before. `scripts/capture-guide-shots.mjs` still takes the pictures (a headless run: ask the owner first).

## The words (4 Dec 2026)

`python3 scripts/guides-words.py` (needs `pip install pypdf pymupdf`) says every paragraph and caption of `tests/fixtures/guides-edits.json` again in both PDFs, in place: found by its `find3d` words, rewritten in its own text block at the same size, leading and place, never longer than the lines it had. A sentence the app makes untrue is a one-line edit of the table and a run of the script; no headless run. Since 4 Dec the guides say where the build tab is turned on (Settings > Diagnostics > Preview pill), in step 1, under the first pictures and in the bug report line, because the tab is off by default (1 Dec); `tests/guides.test.ts` holds that while the default is off.

## The pictures (25 Nov 2026, review R8)

Ten shots of the running 3D app replace the earlier ones, in place and in the same shapes (five screens, each on a Mac-size window and an iPhone-size one): the top bar with the PREVIEW tab, the main menu open, the Tests card, the portal vein card, and Settings with Copy feedback report ringed. Each shot is cut to the shape of its place in the PDF; `scripts/capture-guide-shots.mjs` takes them and `tests/fixtures/guides-edits.json` (`pictures`) says which shot replaces which picture.

```
VITE_CHANNEL=preview VITE_BUILD=<branch>@<commit> npx vite --port 5173 --host 127.0.0.1
node scripts/capture-guide-shots.mjs /tmp/shots                 # about 6 minutes: headless Chromium on SwiftShader, one page load a minute
python3 scripts/guides-pictures.py /tmp/shots                   # lays the ten shots into the committed PDFs (copy-guides.py is retired) and stamps the display face they were taken under
```

- **The pill in each picture names the build it was taken on** (`PREVIEW · <commit>`), so a tester's screenshot can be compared with the guide's. Retake after a change to any of the five screens, with `--refresh`; the captions and the words stay.
- **The Settings row is Copy feedback report** and is always there (no address, no build variable). Taking the Settings pictures alone: `GUIDE_SHOTS=5 node scripts/capture-guide-shots.mjs <dir>`, then `python3 scripts/guides-pictures.py <dir> --present` (the other eight pictures and the display-face stamp stay). The guides carry no address (`tests/guides.test.ts`).
- The figure is drawn by the software renderer, not a GPU: the shading is the same, edges can be a touch softer than on a Mac. Retake on the Mac if a picture ever has to be exact.
- `--refresh` also says the changed paragraphs again from `guides-edits.json` (found by each paragraph's `find3d` words), so a sentence the app made untrue is a one-line edit there and a `--refresh`.

## What is not done

- **The words follow what the 3D app does today.** A sentence the 3D app makes untrue is changed in the PDF. Check each sentence against the app before the guide goes to a tester, and change `guides-edits.json` for any that is not true yet.
- No fonts are embedded: the guides use the PDF's own Helvetica.

## When to update them

When a change alters anything a guide shows or says (buttons, Settings rows, Copy feedback report, the first steps), update both PDFs in the same push and keep the file names. A Settings picture and its rows must match the app's Settings sheet (Appearance: Light, Soft, Dark, Navy, Black, System; Display: Figure Basic, Balanced, Rich and a More page holding Blur effect, Figure detail, Sharp while moving and the Figure depth switches (docs/approved/figure-presets.md); Keyboard shortcuts; and on iPhone and iPad, Teaching card on top). Auto detail was removed on 19 Dec. `tests/guides.test.ts` checks the files exist, point at the 3D preview and carry no address.
