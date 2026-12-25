# Shell gaps

> **History, not a to-do list.** A 19 Nov audit; its statuses are not kept up to date.

Audit of the shell-level features (19 Nov 2026). Status: **ok**, **partial**, **missing**. "Done here" is what this push changed.
Nothing here has been run on a device: "ok" means the code and its tests agree with the spec, not that the owner has checked it.
The tests for this push are in `tests/shell-gaps.test.ts`.

| Feature | Status | Action |
|---|---|---|
| Settings rows: Appearance (Light, Soft, Dark, Navy, Black, System), Display (Blur effect, Figure detail and its two steps, Sharp while moving, Keyboard shortcuts), Diagnostics, Reset | ok. No "Flow marks" row or setting (`tests/looks.test.ts` holds it out) | none |
| Settings > Advanced physiology | ok: the page has its four sections and the three actions (`settings/Advanced.tsx`); re-checked 21 Nov | none |
| Settings > Copy feedback report | ok: always there, copies the report and sends nothing; no address in the repo or the build (`tests/feedback-short.test.ts`, `tests/release.test.ts`) | none |
| Keys: Space, `[ ]`, `.`, Z, Ctrl/Cmd Z, P, A, L, `+ - 0`, `/`, Ctrl/Cmd K, ?, I, T, J, 1-9, Esc, held key is one press, text field keeps its keys, keys-off leaves Esc and Ctrl/Cmd | ok (`keys/keymap.ts` is a port) | none |
| Shift C also cycles the lens | was missing | done: `keymap.ts` |
| ? in a talk opens the guide at "While presenting" | was missing (opened at the top) | done: `useKeys.ts` |
| Esc in the sinusoid backs out to the lobule | was missing | done: `useKeys.ts` |
| + - 0 and `.` are the page's (a held key never scrolls the page behind) | was partial | done: `useKeys.ts` |
| Esc also cancels a shunt placement and drops the tool to Select | ok: `action/shunt.ts` listens for Esc in the capture phase, calls the placement off and reselects the vessel it started from (the 3D app has no Select tool to drop to); re-checked 21 Nov | none |
| J held injects dye, release lets go (keyup) | done 21 Nov: `useKeys.ts` asks for a held bolus on keydown and lets go on keyup or when the window blurs | none |
| While presenting: arrows, Home/End, number then Enter, G list, P presenter view, B or `.` black, F full screen, Esc, `?` | ok (`deck/clicker.ts`, `useDeckInput.ts`; a focused button keeps Enter and Space as in `key-owner.js`) | claims added in `parity/b1.ts` |
| While presenting: L laser | was missing (L did nothing) | done: `deck/laser.ts` + `laser.css`: five plates under the cards (the window with its soft edge, four plain plates round it) moved by `transform`, shown by `opacity`; kept from slide to slide, put away under the black screen, when the window loses focus and when the talk ends; Esc is the talk's; a held finger shows it only on the figure. The pen (D, E) is not lifted |
| While presenting: -> "during a time-lapse, run it to its end" | ok (re-checked 21 Nov): `ui-store.ts` `move` asks `lapseNext()` first (`deck/lapse-next.ts`) | none |
| Reach and act: Tab then Enter to reach a vessel | ok (`scene/labels/VesselWalk.tsx`) | claim added |
| Reach and act: arrows step through the stations (SMV, splenic, portal, sinusoids, hepatic veins, IVC, right atrium); Shift + arrow follows the vessel along the flow | done 21 Nov: `labels/walk.ts` `stationStep`; Left/Right step the stations and announce "Station n of 7", Shift + arrow follows the flow (Up/Down keep the roving step through every stop) | none |
| Blood menu: Pressure values, Key / All / None are switches | ok (re-checked 21 Nov): Key / All / None are read by the anatomy labels (`LabelLayer.tsx` `level`), the circuit and lobule captions. Pressure values now takes the number off the anatomy's and the circuit's labels (`controller.ts` `chips`) | none |
| Lobule Layers > Bile | partial: switch stored, no bile drawn | for owner B8 |
| Top bar: patient pill, Blood, lens with key, Treat, Tests, History, gear, Search; compacting (`data-fit` 1-3, two rows last) | ok (`shell/bar-fit.ts`, `use-bar-fit.ts`, `tests/bar-fit.test.ts`) | Treat, Tests, Layers claims flipped to wired |
| Top bar: a button that comes or goes (Layers chip, Sinusoid pill, name length) glides, never pops (FLIP) | ok: copied whole (`shell/topbar-motion.js`, started by `TopBar.tsx`); the GPU-glass helpers answer "no" (`topbar-motion-deps.ts`), so it takes the plate-copy path | none; seen on the Mac only |
| Footer credit | ok (`shell/Credit.tsx`) | none |
| About the model, References, Privacy (with "Clear my data on this device") | ok (`shell/Pages.tsx`, copied by `scripts/copy-about.mjs`) | claims flipped to wired |
| Guide (what it is, keys, while presenting, reading the figure, thresholds, disclaimer) | ok (`shell/HelpSheets.tsx`) | none |
| Print notes (handout) | ok for the handout page (`deck/handout.ts`) and the copied print rules. Printing the figure itself is blank (a WebGL canvas without a kept buffer) | none; noted |
| Offline: register the worker, hold every built file, a stale tab is offered a reload | ok since: `main.tsx` calls `registerPwa()` after the first picture, once the page is idle | none |
| Update toast "A new version of the simulator is ready." with Reload; held in a talk, asked again after 30 s | ok: `pwa/register.ts` `UPDATE_TOAST` "A new version is ready. Reload whenever it suits you.", held while a talk plays; the worker answers `pps:files` (`scripts/pwa.mjs`). The app never reloads by itself (owner, 1 Dec) | none |
| Manifest, icons, apple-touch icon, standalone | ok | none |
| `index.html` head: description, author, copyright, share card, theme colour per scheme, status-bar style, SVG icon | was partial | done: `index.html`, with a share picture since (`og:image`, `public/brand/og.png`, 1200 x 630) |
| Loading cover (mark, name, wait bar after 1.2 s, never under 600 ms, fade out), noscript note, "couldn't start" and "still loading" messages | was missing (a blank ground until React) | done: `index.html`; lifts when React puts the first screen in `#root`, by itself after 20 s. A runtime error that is not a SyntaxError only gets the 15 s "Still loading" message |
| Unsupported-browser list and the old-browser note; `?embed` | missing (3D needs WebGL 2; `NoWebGL.tsx` says so) | not planned |
| Deep links `?script=&slide=`, `?preset=`, `?home=` | ok (`shell/open-link.ts`, `deep-link.ts`) | none |
| Share link: Copy link to this view carries patient, sliders, view, selection, camera; read on load and when pasted into an open tab | partial: `Copy link to this view` writes `?preset=<id>` only. The writer and reader for the full state already exist (`ui/shell/share-state.ts`, `debug/packet/apply.ts`: camera, sliders, view, lens, figure switches, picked vessel in `#x=`) but only the preview copy's bug-packet trigger reads it | for owner share links (`search/*`, `deep-link.ts`): write `stateLink(stateNow(), baseOf(location))` for the command, read `#x=` on every build after the deep link, and on `hashchange` ("This shared link could not be read." on a bad one) |
| Search commands Lobule view and Tests are listed as not working | partial: both run (`goToView('lobule')`, the `tests` feature); `search/wired.ts` does not say so | for owner search (`search/wired.ts`): add `Lobule view` and `Tests` to the View group |
| Search > Guide and shortcuts opens the Help menu | done 21 Nov: `sheet: 'guide'` | none |
| Accessibility: live region, the figure's one-line description, slide announcer, reduced motion (nothing pops), control names, focus rings (the stylesheet), `lang` | ok (`ui/a11y/*`, `docs/accessibility.md`; not yet read with a screen reader) | none |
| Tester guides | ok (`scripts/copy-guides.py`) | none |

## For owners (summary)

- **Settings (menu fixer):** Advanced physiology has no work behind it. No Flow marks anywhere (kept).
- **Share links, search, deep links:** full-state Copy link to this view and reading `#x=` on every build; View > Lobule view and Tests marked wired; Guide and shortcuts opens the Guide.
- **PWA / boot (`main.tsx`, `scripts/pwa.mjs`):** call `registerPwa()`; answer `pps:files` in the worker (the update toast is ready in `src/pwa/register.ts`).
- **Treat / action:** Esc cancels a shunt placement; J's key release; the shell's Esc order now ends in sinusoid, then talk.
- **B6 (labels):** station walk with the arrows, Shift for along the flow; Blood menu Pressure values / Key / All / None on the anatomy labels.
- **Presenter (B12):** `->` during a time-lapse runs it to its end; the pen (D, E) is not lifted.
- **Done (audit 5.5):** the top bar's FLIP glide (`topbar-motion.js`).
