# How the app is put together

A map for someone new to the code. Rules are in AGENTS.md, current state in HANDOFF.md, folder owners in docs/interfaces.md.

## The folders of `src/`

| Folder | What is in it |
|---|---|
| `engine/` | The circulation model and its workers. `hales/` is a pinned copy of the engine repository, never edited here. `model/` is how the app names its modules. |
| `clock/` | The one frame loop and the one source of time. |
| `shared/` | Small leaves both the figure and the screen read. |
| `state/`, `looks/` | Saved settings; the colours of each look. |
| `clinical/` | Every dose, threshold and definition, typed once (`facts.ts`). |
| `boot/`, `pwa/` | Loading in order, file fetches, offline. |
| `scene/` | The 3D figure: anatomy, circuit, lobule, sinusoid, camera, labels. |
| `decks/` | The talks and what the app adds to them. |
| `ui/` | The screen: cards, charts, Tests panes, menus, the talk player, printed notes. |
| `debug/`, `ui/debug/` | Self-test, audits, inspector. Loaded only when asked for. |

A file imports from its own tier or below (docs/layers.md). The tiers hold per file: two folders may import each other through different files.

## One frame

`clock/frame.ts` runs five phases in order, only while something asks: **engine** (take the newest model frame), **tween** (move eased values), **camera**, **render** (draw the 3D, only if it changed), **tags** (move labels). Code registers with `clock.on(phase, fn)` and asks for frames with `clock.hold` or `clock.invalidate`. Nothing is drawn when nothing moves.

## The model and its workers

The model runs off the main thread (`engine/worker.ts`); `engine/pool.ts` is the one place a simulation worker is started.

- **Live**: the patient the figure shows. `engine/boot.ts` starts it; send with `sendEngine(message)`; frames land in `engine/store.ts` (`useEngine`, `latest`).
- **Sequence**: a talk's slide states, one after another (`decks/hp/calc.ts`).
- **What-if**: the Model line's "settled with this treatment".
- **Sweeps**: the curve and menu cards' runs.

Messages are typed in `engine/hales/host/protocol.d.ts`. Other workers (lobule drawing, vessel skins, picture encoding) do drawing work and run no model.

## From a talk to a card

1. The talk's words are a plain object in `decks/{ag,hp,rw,nw}/`.
2. `decks/source.ts` `loadSource(id)` reads it and lays the app's additions on (`decks/overlay.ts`, keyed `deck/slide`; also where a slide is cut into more slides). **A sentence in a talk file can be amended there**, so look in both.
3. `decks/hp/deck.ts` `toDeck` turns it into the `Deck` the screen plays (`decks/schema.ts`): camera, lens, tiles, case.
4. `decks/hp/link.ts` moves the model and the figure as the talk moves.
5. `ui/cards/` lays out the cards. A slide's chart is its `tool: { kind }` (`decks/hp/tool-spec.ts`), mounted by `ui/talk/ToolCardBody.tsx` as a card from `ui/charts/` or a Tests pane from `ui/tests/`.

## Numbers worked out at build time

So a talk opens with no wait, `scripts/bake-*.mjs` work out each talk's slide states and chart series into `public/baked/`, named by the engine pin. The page reads them through `ui/charts/baked/`; a file that is missing means the number is worked out live (slow) and is counted as a fault (`shared/caught.ts`).

## Where state lives

There are many small zustand stores, each with one owning file, all listed in docs/store-owners.md. Start with: `state/settings.ts` (saved settings), `ui/ui-store.ts` (where the talk is, screen size, card boxes), `engine/store.ts` (the model), `ui/surface/` (which panels and menus are open).
