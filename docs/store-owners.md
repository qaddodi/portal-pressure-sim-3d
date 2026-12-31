# Who owns which store

One owner per fact (13 Dec 2026, review recs section 8). The app keeps its small shared facts in zustand stores (67 today, one `create(...)` each). This file says which module owns each store, and
what that owner is for. It is checked: `scripts/lint.mjs` fails when a store is made that is not listed here, or a row names a store that is gone.

## The two rules

1. **Only a store's own file writes it.** `useX.setState(...)` is called only in the file that makes `useX` (lint rule `store-set-state`, `scripts/lint-rules.mjs`, no allowance).
   Every other file asks the store for a named change: an action on the store (`useShell.getState().clearOverlays()`), or a function the store's file exports
   (`setPresetId(id)`, `caseMoves.leftAt(day)`, `setTestsPlace(place)`). Reading is free: any file may read any store (`useX(selector)`, `useX.getState()`, `useX.subscribe`).
2. **A fact has one store.** Before making a store, look here for the fact. A second copy drifts (the engine's shown patient is `useEngine.presetId` and the shell's is `useShell.patientId` on purpose:
   the first is the model loaded, the second is the person's label for it; the places that change one change the other with a call each, see `ui/patients/index.ts`).

To change who may write a fact, change the owner's file (add the action), not the caller.

## Adding or moving a store

1. Make the store in the module that owns the fact (the folder that writes it, not the one that happens to read it first).
2. Give it its writers in the same file: actions in the `create` body, or exported functions beside it. A plain `create(() => ({...}))` store with callers elsewhere gets exported functions.
3. Add a row below. Keep the table sorted by file within its group.

## Known follow-ups

- **Patch doors.** `useBig`, `useLabels` and `useFigure` (scene/labels) still have a generic `set(patch)` action, which does what `setState` does under another name. Their old callers stand
  (21 lines in `src/`); lint rule `store-patch-set` fails a line that adds or changes one, so each caller moves to a named action as its file is touched.
- **Reading the other way.** The scene reads stores the UI owns (`useUi`, `useShell`, `useTestsRoom`, `useCaseRoom`, `useSelection` ...): see `docs/layers.md`, which holds the scene-to-ui count.

## The table


### Engine, boot and page

| Store | Owner module | The fact it owns |
|---|---|---|
| `useCrashNet` | `src/boot/crash-net.ts` | Whether faults came so fast the page says it is broken (the error note reads it). |
| `useStates` | `src/decks/hp/calc.ts` | A talk's computed states, per slide: the finished results and the failures of the off-screen second engine. |
| `useLapse` | `src/decks/hp/lapse.ts` | The time-lapse counter of the slide on show: its key, the days played, the days in all, and whether it is done. |
| `useEngine` | `src/engine/store.ts` | The engine as the page sees it: status, the patient's preset, the headline pressures, blocked-vein and stent flags, a crash or a stall. Written by `adoptFrame`, `setPresetId`, `setCrashed`, `setStalled`. |
| `useParamsTick` | `src/engine/store.ts` | A counter that rises with every change to the page's copy of the patient's parameters, so a card that lists them reads again. Written by `bumpParamsTick` (and `setParams`). |
| `useUpdate` | `src/pwa/update-state.ts` | Whether a newer build than this page is out (its short commit). Written by `found` and `clear`. |
| `useRecipient` | `src/ui/graft/recipient.ts` | The living-donor graft recipient's body weight, for the graft-to-recipient weight ratio. The model has no weight. Not saved. |
| `useSettings` | `src/state/settings.ts` | The viewer's settings, saved on this device (look, blur, figure detail, switches). `set`, `setMany`, `setLook`, `setBlur` save; `setUnsaved` is for this visit only. |
| `useSettingsTab` | `src/ui/settings/open-tab.ts` | Which of Settings' three tabs is on show. Written by `setSettingsTab`; the sheet opening sets Look, or the tab a row asked for (`openSettingsAt`). |

### Scene (the figure)

| Store | Owner module | The fact it owns |
|---|---|---|
| `usePick` | `src/scene/api.ts` | The vessel picked in free play (topology edge id). |
| `useBlood` | `src/scene/blood/options.ts` | The Blood menu's choices: moving blood, key routes only, pressure values, collaterals, organ names. Saved. `set` saves, `setUnsaved` is for this visit only. |
| `usePaper` | `src/ui/paper/options.ts` | The Figure for a paper page's four choices (width, panels, labels, file) and whether a figure is being drawn. Not saved. |
| `useCircuitTurn` | `src/scene/circuit/pref.ts` | Whether the Circuit stands upright or wide (follows the screen, the turn button changes it). |
| `useProbes` | `src/scene/devices/probes/state.ts` | What the Tests devices on the figure are asked to show: the Doppler probe, the FibroScan probe, the endoscope. |
| `useFileLoss` | `src/scene/file-loss.ts` | Which of the figure's data files did not load, for the note over the figure. |
| `useGlLoss` | `src/clock/gl-loss.ts` | Whether the graphics context is gone. |
| `useIntent` | `src/scene/intent.ts` | What the figure should show, as plain data in layers (one writer per layer). |
| `useFigure` | `src/scene/labels/store.ts` | The slide's figure marks the labels draw: cards, calipers, spans, reads, lit parts. Written through its `set` patch (an open door). |
| `useLabels` | `src/scene/labels/store.ts` | What the label layer needs from the talk and the viewer: pressed lens, key, quiet, organ names, procedure cards. Written through its `set` patch (an open door: see the follow-ups below). |
| `useLens` | `src/scene/lenses/store.ts` | Which lens the figure wears. Written by `setLensId`, which only `sceneApi.setLens` calls. |
| `useLobulePick` | `src/scene/lobule/pick-store.ts` | What the last tap on the lobule picked. |
| `useStainWait` | `src/scene/lobule/stain-wait.ts` | The stain asked for that the figure is still getting ready. |
| `useSinusoidNames` | `src/scene/sinusoid/explain-store.ts` | The sinusoid's names placed, the one explained and its target. |
| `useSplitUi` | `src/scene/twin/split.ts` | The split orbit's driver: on or off, the two sides and their boxes. |

### Shell and surfaces

| Store | Owner module | The fact it owns |
|---|---|---|
| `useRecording` | `src/ui/capture/record-model.ts` | What Record window is doing (idle, recording, saving). Written by `setRecordPhase`. |
| `useSwitching` | `src/ui/patients/switching.ts` | A patient is being switched: shown numbers roll to the new patient's. |
| `useScopeWant` | `src/ui/scope/scope-want.ts` | Which slide of which deck wants the scope ring on the varices. |
| `useContextMenu` | `src/ui/shell/context-menu/store.ts` | The figure menu's open state: where, by finger or pointer, and on what. |
| `useFootNote` | `src/shared/foot-note.ts` | Where the foot note (toast) stands, published for the figure's labels to keep off. |
| `useShell` | `src/ui/shell/store.ts` | The shell: the view, the sheet or menu open, panels, dialog, the toast, the figure's switches, the transport, the shown patient's id, the refit counter. Written only by its own actions (`open`, `close`, `closeAll`, `clearOverlays`, `showDialog`, `closeDialog`, `setMenu`, `setView`, `setLanded`, `bumpRefit`, `setTransport`, `setPatientId`, `say`, `setFigure` ...). |
| `usePanelRoom` | `src/ui/surface/room.ts` | The box each open panel stands in: the one room channel the figure's room is taken from. |
| `usePanelOrder` | `src/ui/surface/wire.ts` | The open panels in the order they came up. |
| `useUi` | `src/ui/ui-store.ts` | The talk and the screen: the deck on show, the slide position, the aside a question opened and the slide it goes back to, the viewport, the wallet card, the readings the cards print, the cards' boxes, the figure's room. `putPosition` and `clearReadings` are for the snapshot tool and a talk's link. |

### Cards, talks and the case

| Store | Owner module | The fact it owns |
|---|---|---|
| `useBig` | `src/ui/bigtime/store.ts` | The timeline chart: what is drawn, the days shown, the crosshair day, the side column. Written through its `set` patch (an open door). |
| `useGuard` | `src/ui/case/guard.ts` | The question the case guard has up (a step that would leave the case), or none. |
| `useCaseRoom` | `src/ui/case/room.ts` | What a playing case takes from the figure: the cut and the card's height. Written by `setCaseCut`, `setCaseCardH`, `clearCaseRoom`. |
| `useCase` | `src/ui/case/store.ts` | Where the case is: its phase, patient, stops, the stop it is at, the day. Written only by `caseMoves`. |
| `useLink` | `src/ui/charts/link.ts` | What the card and the figure point at in each other: the word, the vessel under the pointer, the picked vessel. Written by `linkMoves`. |
| `useCompare` | `src/ui/compare/store.ts` | Compare: the moment pinned and which of Then, Now and Change the figure shows. |
| `useDialogs` | `src/ui/deck/dialogs.ts` | The one small question the talk library asks (name, confirm, link, import). Written by `askText`, `confirmDialog`, `showLink`, `openImport`, `closeDialog`. |
| `useInteract` | `src/ui/deck/interact-state.ts` | What the room committed to on the slide that asked a question. `open`, `commit`, `uncommit`. |
| `useAfter` | `src/ui/deck/procs-state.ts` | The state the slide's procedure leaves the patient in (key and fingerprint), once worked out. |
| `useProc` | `src/ui/deck/procs-state.ts` | The slide's procedure as the teaching card shows it: steps, the one on show, whether it can play. |
| `useWarm` | `src/ui/talk/controls-run.ts` | What each compare button puts the slide's readings at, worked out ahead of the press. |
| `useScripts` | `src/ui/talk/library.ts` | A counter that rises when the saved scripts change, so the menu reads them again. |
| `useTables` | `src/ui/talk/table-rows.ts` | The patients behind a summary table's rows. |
| `useToolPatch` | `src/ui/talk/tool-options.ts` | The options a slide's instrument shows now, laid over the slide's own. |
| `useSliderAt` | `src/ui/talk/variant-words.ts` | Where a slide's what-if slider stands. Written by `setSliderAt`. |
| `useVariant` | `src/ui/talk/variant-words.ts` | The words (and state) a compare button put on the teaching card, for one slide. |
| `useTimeline` | `src/ui/timeline/store.ts` | What the History list and play bar read of the timeline: revision, count, can undo, can redo. Written by `publishTimeline`. |
| `useTreat` | `src/ui/treat/store.ts` | Treat: whether its card is open, its tab, whether Changes is the page showing. |
| `useWhy` | `src/ui/why/store.ts` | The Why panel: the metric asked about, its state and result. |
| `useShown` | `src/ui/deck/remote/remote-shown.ts` | The iPhone remote page's copy of the talk: the line's state, what the Mac last said, the slide list, the picture and what Find found. Lives on the phone only. |
| `useRemote` | `src/ui/deck/remote/remote-store.ts` | The iPhone remote on the Mac: the address its join code carries, and whether a phone is running the talk. Written by `remoteAddress` and `remoteHeard`. |

### Tests and actions

| Store | Owner module | The fact it owns |
|---|---|---|
| `useActionRoom` | `src/ui/action/action-room.ts` | The height an open action card takes from the figure's room. |
| `useFigure` | `src/ui/action/panels.ts` | The lumen cross-section component once its chunk is in (private to panels.ts; the name is the same as the labels' store). |
| `useSelection` | `src/ui/action/selection.ts` | What is selected on the figure (a vessel, an organ, a lobule part): one at a time. |
| `useShunting` | `src/ui/action/shunt.ts` | The shunt waiting for its target vessel. |
| `useStentLeads` | `src/ui/action/stent/StentPanel.tsx` | Which stent editors show, and which holds focus. |
| `useReady` | `src/ui/action/stent/stent-load.ts` | Whether the stent editor's chunk is loaded (private to stent-load.ts). |
| `useDopplerProbe` | `src/ui/tests/doppler/probe-state.ts` | The Doppler's probe vessel and sample gate, outside the pane. |
| `useEus` | `src/ui/tests/endo/eus-run.ts` | A counter that bumps when a word on the EUS-PPG card changes. |
| `useScope` | `src/ui/tests/endo/scope-state.ts` | What the Endoscopy tab is doing for the scene's devices. |
| `useFibroProbe` | `src/ui/tests/fibro/probe-state.ts` | What the FibroScan pane tells the figure: organ, reading, whether on. |
| `useMeasured` | `src/ui/tests/hidden.ts` | Whether the HVPG has been measured and the last measurement. |
| `useRun` | `src/ui/tests/ir/run.ts` | A counter that bumps when a word on the IR pane changes. |
| `useIr` | `src/ui/tests/ir/store.ts` | The IR pane's view (Measure or TIPS) and which stent it is on. |
| `useOwner` | `src/ui/tests/owner.ts` | Who owns the figure's procedure layer right now (the IR pane or the EUS-PPG). |
| `useTestsRoom` | `src/ui/tests/room.ts` | Where the Tests card stands. Written by `setTestsPlace`. |
| `useSlidePin` | `src/ui/tests/slide/pin.ts` | The slide's own settled numbers for a Tests instrument in a data card. |
| `useTests` | `src/ui/tests/store.ts` | The Tests card: whether it is up, which instrument it shows, the FibroScan organ. Remembered on this device. |
| `useViews` | `src/ui/tests/views.ts` | Each Tests tab's inner view, kept when the pane unmounts. |
