# Before and after page

The owner's ask, 22 Dec 2026: one private page, opened from this project on his phone, showing only the slides a push to the preview made look different, each with a before and after picture.
It is not part of the app, and **no push waits for it**: nothing in `pre-push`, the gate or the workflows calls it. It runs beside them, afterwards.

## Run

```
npm run before-after          # exit 0: ready to publish; 3: nothing new or the preview's charts still baking; 2: failed
```

It reads the deployed preview's `build-info.txt`, takes every slide of every talk (iPhone 18 Pro, one still a slide, `scripts/snapshot.mjs`), takes the live app's pictures again only when `main` has moved
(from a local server of that commit: the live site carries no snapshot tool), compares, takes the doubtful ones a second time, and writes the page to `<store>/site/`.
The store is `/mnt/project-files/before-after/`: the last preview pictures, main's pictures and the page. A first run takes about 45 minutes, a later one about 20.

## Publish

One artifact, updated in place (its address is in the project's memory). `<store>/publish.json` names the files to send, one publishing call a list (`batches`, paths under `site/`), and the ones to take away (`remove`). A version holds 256 MiB at most, so the oldest pushes are dropped to stay under it (`page.py`: `KEEP_BYTES`).

## What counts as different

- The words on the cards, charts and figure labels are not the same words (moved words and spacing do not count), or
- a clear change in one place, or a faint one over a large area (`page.py`: `STRONG_PIXELS`, `SOFT_PIXELS`), and it is still there in a second picture.
- A slide with a moving trace has no true still: it is opened by its link and only its words are compared.

The page lists slides by kind: new or removed, wording, figure or layout (outlines moved, not only colour), numbers only, and the rest. A change made to the title or the bottom bar of most slides, or a line
that went or came on a quarter of them, is shown once as an example and is not counted against each slide (`EVERYWHERE`, `SHARED`). "Needs a look", the first view, leaves out numbers only and the rest.

## Limits

One phone size, the light look, each slide at rest: not the later beats, procedure steps, menus, the Tests card's other panes, case playthroughs or printed notes. Motion is never judged.
