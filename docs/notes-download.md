# The plain notes download page

`?notes` leads to `<site>/notes/`, a static page of links to every talk's printed notes with figures. It loads no app, so an old or slow computer can use it (29 Dec 2026).

- `scripts/notes-site.mjs` writes `dist/notes/` at the end of every build from the PDFs in `printed/`: one link a talk, a zip of the core talks and of all (each only when every talk in it is there).
- `.github/workflows/notes.yml` prints them on six runners with `scripts/notes-pdf.mjs` (the app's own Print notes), keeps them in the Actions cache under `printednotes-`, and starts a deploy.
- A talk is printed again when its slides, the engine or the printing code changed. Until the new copy lands the page offers the old one and says the talk has changed.
- A figure the app's own Print notes leaves out is left out here too; the run shows a warning naming it.
- `?notes=list` is the app's own list, which makes one PDF of several talks, or without figures, in the browser.
