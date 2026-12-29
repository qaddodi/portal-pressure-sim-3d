// What every ?flag does, in words (the flags section of docs/debug.md, `npm run debug -- flags`). Split from flags.ts so the prose, which grows a row per flag, is never in the boot entry:
// flags.ts holds the table the page reads at boot (id, group, gate, old spelling); this file is read by the doc generator, the CLI and tests only (tests/boot-entry.test.ts keeps it out of the entry).
// tests/flag-meanings.test.ts holds the two to one set of ids.
import { FLAGS } from './flags.ts';

export const FLAG_MEANINGS: Readonly<Record<string, string>> = Object.freeze({
  perf: "The clock's frame panel: median, p95 and worst frame work, the frames over 20 ms with the phase and who asked for them; Copy (src/ui/perf).",
  joins:
    "Vessel junctions as one merged mesh (docs/junction-skin-spec.md): on by default; ?joins=old is the old overlapping tubes, mesh only the SMV-SV "
    + "confluence, mesh2 every junction; debug, nomarks, noink, noheads: weld diagnostics (every one of them is a switch in the ?inspect "
    + "panel, and debug opens it).",
  inspect:
    "The inspector (src/ui/debug/inspect; ?joins=debug opens it too): an on-screen panel that turns the figure all the way round and changes the joins "
    + "mode, the junction diagnostics (debug tint, no marks, no ink), the shade mode, the flow marks, the ink, the colours and the wireframe of the tubes and "
    + "of the skins, and which layers are drawn, live, with Copy. The programs carry its hooks only on a page that asks for it.",
  gl:
    "Every shader program the app can use, compiled on this device: one line each, green or red, with the driver's own log and Copy "
    + "(src/debug/gl-check.tsx). Open it once per build on the iPhone, the iPad and the Mac.",
  watch:
    "The motion recorder (preview copy or a local run): keeps 20 seconds of camera, label and card numbers, judges them with the motion rules and shows a "
    + "red dot with the findings (src/ui/debug/watch).",
  debug:
    "The debug page (the card gallery, with Report and Full check on its bar; the motion recorder is on by default). ?debug=check is the Phone check, "
    + "?debug=full its long walk.",
  gallery: "The old spelling of ?debug (?gallery&sweep=... runs the Sweep; the sweeps still open it so).",
  check: "The old spelling of ?debug=check, the Phone check (?check=full for the long walk).",
  sweep: "The debug page: run the Sweep over these specimens (a list, or affected).",
  audit:
    "The self-test (src/ui/debug/audit): walks every view, sheet, patient and every slide of every talk by itself, measures layout spill and covered text, "
    + "load times, fade lengths (snaps), frames a second, hitches and console errors, and ends in one report with Copy. Bare ?audit on a Mac runs the app in "
    + "iPhone, iPad and Mac frames one after the other; ?audit=here runs this screen only (do this on the iPhone and iPad). No AI, nothing sent anywhere.",
  promotion: "The promotion pictures on a Mac (src/ui/debug/promo, docs/debug.md): ?promotion&pick=lobule:4&sizes=mac,iphone.",
  stress:
    "The stress capture on any device (src/ui/debug/stress, docs/debug.md): ?stress opens a page with one Start button; it takes key slides, frames inside the main transitions, "
    + "the menus and sheets in an iPhone, an iPad and a Mac layout, one frame at a time, and ends in one small zip with REPORT.md and notes. As audit=capture&stress=<layout> it is the frame.",
  req:
    "An audit request (src/ui/debug/request, docs/audit.md): ?stress&req=feature:junctions or ?audit=frames&capture=1&req=random:10@4471 takes the slides the request names "
    + "(a talk, a slide, a feature's, or a seeded random draw) instead of the page's own set, in the sizes of its layout: parts; the line and the seed are printed in the README. "
    + "Write + as %2B.",
  go: "Starts the page's run at once (?stress&go=1).",
  layouts: "The stress capture's layouts: layouts=iphone,mac (a comma list of iphone, ipad-portrait, mac); default all.",
  safe: "A framed phone's safe edges, px (safe=47,0,34,0).",
  promo: "The promotion capture frame's pixel ratio (audit=capture&promo=3).",
  extras: "The promotion frame's pictures that are not slides (extras=history:hist-bleed:3,overview:patients): a case at a stop, the menu.",
  sizes: "The self-test frames: which sizes (comma list of device ids: iphone, ipad-portrait, ipad, mac, mac-short, iphone-landscape).",
  parallel: "The self-test frames: parallel=1 runs every size at once (faster; frame rates and timings are then not valid).",
  depth: "The self-test: depth=quick walks the views, three slides of every talk and the collateral patients; depth=full (the default) walks everything.",
  speed:
    "The self-test: speed=N (1 to 20) runs the page's clock, its timers and every CSS animation N times faster. Layout, words, coverage, errors and settle "
    + "times stay valid (page time); frame rates and GPU-bound never are (stalls are: frame gaps are measured in real time), and above 4 fade, snap and pop "
    + "findings are left out too (the page draws only a frame or two of each ease). The report says what it dropped.",
  sequence:
    "The self-test: sequence=1 walks every talk with Next and Back one press at a time (Back and Next at each stop edge, headings, targets, tab selectors; "
    + "also an element with data-audit-select counts as a selector); sequence=0 leaves it out. Default: on for depth=full, off for quick (the banner has the "
    + "toggle \"Walk every press\").",
  cases:
    "The capture plays every model patient's case with Play the case and photographs every stop (the figure with the stop card and the case bar, the card "
    + "pulled up on a phone, and each Look closer here), into one folder a case with a manifest, in the same zip (src/ui/debug/audit/capture-cases.ts): "
    + "?audit=frames&capture=1&sizes=iphone,mac&cases=all (or ?audit=here&cases=all on a device; cases=hist-bleed,hist-tips names some). Cases alone unless "
    + "slides=1 adds the slides.",
  slides: "The capture with cases: slides=1 takes the slides of the talks as well (before the cases), in the same zip.",
  fast:
    "The capture's slides on the snapshot method (the default): each slide is reached with the figure not drawn, the figure drawn once and the picture checked after it, "
    + "with a per-slide ms log (timing.csv) in the zip. fast=0 is the older walk, which also takes a slide's choices and a phone's second view.",
  method:
    "The capture's method: the default is the static renderer (src/debug/snapshot/static); method=snapshot takes the slides through the presenter's way in the snapshot host.",
  apply:
    "The static capture sets each slide's stop and beat in one step instead of pressing to them (src/debug/snapshot/static/apply.ts); apply=walk presses to them as a person does "
    + "(it steps a procedure or a tool on the way).",
  seed:
    "The audit's Capture seed (a whole number): the random choices draw the same slides again, so `?audit=here&seed=1801860419` with Random 5 is the README's random:5@1801860419. "
    + "Blank: a new draw every run.",
  panels: 'Static audit only; the Capture panel\'s "Skip tucked views" box. panels=expanded omits tucked views and their button variants. Landscape instrument views stay in the queue.',
  quiet: 'Static audit capture. quiet=timer brings back the final 24 ms timed hold; by default it is skipped on an idle page with a converged, unchanged layout.',
  bank:
    "The static capture's bank=0 loads each slide's patient as a person's tap does. By default a slide's patient is made once on the second engine, kept (in memory and in the browser's storage) "
    + "and put back with one restore, so a second audit of the same slides makes no patient (src/ui/talk/model-bank.ts).",
  finish:
    "The fast capture waits for the GPU to finish each picture's draw, so gpu_draw_ms in timing.csv is the draw itself "
    + "(a profile's question: the read back waits for it otherwise, and the total is the same).",
  looks: "The capture of cases: looks=0 leaves out the Look closer here pictures of each stop.",
  layout:
    "Layout only, no GPU (src/boot/layout-only.ts, scripts/layout-check.mjs): the page boots without WebGL, builds the scene's camera and labels "
    + "but draws no figure, so a browser with no graphics card "
    + "runs the app in a few seconds. Cards, labels, menus and the copyright line are real DOM and are judged by the self-test as usual; colours of the figure, shapes and shaders are NOT checked. "
    + "Use with ?audit=here (npm run layout-check does).",
  lod:
    "Organ detail: lod=0 keeps the finest organ meshes at every zoom, lod=1 the coarser ones (stomach, spleen, left kidney, right atrium) at every zoom; "
    + "left off, the figure picks by how large it is drawn (src/scene/organs/lod.ts). For before and after stills.",
  noglass:
    "The self-test: noglass=1 turns the frosted-glass blur off for the run (html[data-noglass]), so a second run shows what the glass costs the talk-open "
    + "frame rate.",
  zoomflat:
    "Card zoom, drawn flat (zoomflat=1): while a card is zoomed its carrier holds a flat translate (no translate3d), the cards wear a solid fill with no blur behind them, "
    + "and nothing is pinned to its own layer, so Safari draws the scaled card as a plain flat layer. "
    + "The glide and the layout are the ordinary zoom's. Off by default; a way to compare sharpness in Safari (base-overrides.css).",
  laidzoom:
    "Card zoom laid out at its real size (laidzoom=1): when the glide lands, the card's carrier takes CSS zoom and the card loses its scale, so Safari draws it natively and sharp "
    + "(cards/card-zoom-settle.ts). A card whose words would wrap differently stays a scale (body[data-zoom-laid] says why). "
    + "Off by default until the Mac measurement (scripts/zoom-measure.mjs) shows every card unmoved.",
  look:
    "The Mac look board (bare ?look): walks about 40 fixed states (patient, view, look, device) in one frame, "
    + "reads the figure canvas in the frame that draws it, shows it beside the saved baseline and the difference (src/debug/look-board.ts, look/README.md).",
  capture:
    "One look-board state (the look board's own frame opens it): ?capture&look=dark&preset=cirr-decomp&view=circuit&chevrons=0&orbit=25 applies it in "
    + "memory (nothing saved) and window.__look hands out the canvas (src/debug/look-app.ts).",
  snapshot:
    "With ?capture: the snapshot tool's own page (scripts/snapshot.mjs, docs/snapshot.md). The look board's automatic apply does not run; window.__snapshot takes one request at a time, "
    + "walks the app's own actions to the asked state, and hands back a ticket the runner checks after the browser's screenshot. Preview or local run only.",
  only: "The Phone check or the Sweep: just these journeys or specimens (comma list).",
  steps: "The Phone check: steps=0 leaves out the per-step rows.",
  fresh: "The Phone check: fresh=1 forgets a walk the browser was part way through.",
  decks: "The capture panel starts with whole decks chosen (audit=capture&decks=1).",
  mode: "The self-test frames: mode=test opens on the test side of the panel; otherwise capture.",
  notespages: "The capture's printed-notes pages to take (audit=capture&notespages=...).",
  pick: "The capture's random draw, as a line of the request (pick=...), and the panel starts on it.",
  rest: "The self-test: rest=1 walks the views, sheets and patients as well when only some talks were asked for.",
  talks: "The self-test: talks=a,b walks just these talks.",
  view: "With ?capture: the view of the state (view=circuit).",
  orbit: "With ?capture: the turn of the figure in degrees (orbit=25).",
  chevrons: "With ?capture: chevrons=0 takes the state without flow marks.",
  paced: "The snapshot tool: ?paced makes it wait for the page's own frames instead of drawing directly.",
  script: "Open this talk (with ?at=<slide id>, or the older ?slide=N).",
  slide: "Open this slide number of ?script; a slide id (?at=) wins over it.",
  at: "Open this slide of ?script by its id: the form the app writes, which survives a talk being reordered.",
  slideId: "The older spelling of ?at, in links made before it.",
  "presenter-view": "The presenter's window: the talk's notes, clock and next slide on a second screen.",
  remote: "The iPhone or iPad remote for a talk (the code is in the address).",
  take: "The take-home page of one talk (take=<talk>): open the talk or its printed notes.",
  notes: "Printed notes as a PDF (notes=<talk>, or several: notes=a,b). Alone (?notes): the list of talks to pick from.",
  tab: "The printed notes opened in a tab of their own (with ?notes).",
  nofig: "Printed notes without the 3D figures: the 3D app is never started (with ?notes=<talk>).",
  r: "A mark the app adds when it reloads onto a newer build; it changes nothing.",
  aa: "Anti-aliasing: aa=msaa, fxaa or off (an iPhone defaults to fxaa, everything else to msaa).",
  key: "Show a lens's key before the lenses are built (key=velocity).",
  capwhy: "Log why each lobule caption was placed where it is, to the console.",
  split: "split=0 keeps the talks' slides whole, without the cuts made for smaller screens.",
  trials: "Mount the trials page over the app.",
  embed: "Run without the offline worker (a page inside another page).",
  preset: "Open this patient preset.",
  home: "Open Patients or Present (?home=explore|present).",
});

/** Every flag, for the doc table and the tests. */
export const knownFlags = () => FLAGS.map((f) => ({ id: f.id, group: f.group, gate: f.gate, meaning: FLAG_MEANINGS[f.id] ?? '', alias: f.alias ?? null }));
