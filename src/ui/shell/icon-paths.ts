// The app's one icon family (owner's pick 3 Dec 2026, "Build all as shown"; docs/approved/icons.md): every glyph a 24 px grid of
// stroke paths, drawn 2.3 wide with round caps and joins, inline so nothing loads and nothing flashes in. One meaning per glyph: a use
// that means something else gets its own drawing, never another glyph's. The comment over each names what it stands for.
export const ICON_PATHS: Readonly<Record<string, string>> = {
  // Stenosis (action card)
  pinch: 'M3 8.5h4.5c2 0 2.5 2.5 4.5 2.5s2.5-2.5 4.5-2.5H21M3 15.5h4.5c2 0 2.5-2.5 4.5-2.5s2.5 2.5 4.5 2.5H21M12 3v4M12 17v4',
  // Thrombus, splenic vein thrombosis
  clot: 'M3 7h18M3 17h18M8.5 12c0-1.8 1.4-2.8 3-2.6 1-.9 3.2-.6 3.8.9 1.2.6 1 2.9-.5 3.3-1 1.1-3.3 1-4 .1-1.4 0-2.3-.7-2.3-1.7z',
  // Fibrosis slider
  fibrosis: 'M3 6c6 0 9 6 18 6M3 12h18M3 18c6 0 9-6 18-6',
  // TIPS, DIPS, Stent open, a stent's Diameter
  stent: 'M3.5 8h17M3.5 16h17M4.5 8l2.6 8 2.6-8 2.6 8 2.6-8 2.6 8 2.6-8',
  // Surgical shunts, Add shunt: a short bridge joining two veins
  shunt: 'M3 5.5h18M3 18.5h18M8 5.5l4.5 13M12 5.5l4.5 13',
  // Band ligation
  band: 'M3 9h18M3 15h18M12 5.5c1.1 0 2 2.9 2 6.5s-.9 6.5-2 6.5-2-2.9-2-6.5.9-6.5 2-6.5z',
  // BRTO, plug, splenic embolisation
  occlude: 'M3 9h6.5M14.5 9H21M3 15h6.5M14.5 15H21M9.5 5.5h5v13h-5zM12 5.5v13',
  // Gastric and esophageal balloon
  balloon: 'M3 12h4M17 12h4M12 7.5c3.2 0 5 2 5 4.5s-1.8 4.5-5 4.5-5-2-5-4.5 1.8-4.5 5-4.5z',
  // HVPG tab, Test in IR
  catheter: 'M7 3v6a4 4 0 0 0 4 4h3.5a3.5 3.5 0 0 1 3.5 3.5V17M18 17a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  // Doppler tab and card
  doppler: 'M8.5 3h7l-1.5 5h-4zM7.5 11.5a6 6 0 0 0 9 0M5 14.5a9.5 9.5 0 0 0 14 0M2.8 17.6a13 13 0 0 0 18.4 0',
  // Endoscopy: the Tests tab, the action card verb and the stop's endoscopy view (the scope: a bending tube, its tip and lens)
  endoscope: 'M4 18.5c0-6.5 3.5-9.5 9-9.5h2.5M15.5 5.5h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3zM18 9h.01',
  // Paracentesis, glue injection
  needle: 'M16 5l3 3-9 9-3-3zM17.5 6.5l2-2M18 3l3 3M8.5 15.5L4 20M13 8l1.5 1.5M11 10l1.5 1.5',
  // Play, Present, Resume, a step rail's Play and the menu's talk rows
  play: 'M8 5.5v13l11-6.5z',
  // Play (time-lapse)
  playlapse: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10 8.5v7l6-3.5z',
  // Pause
  pause: 'M8.5 5.5v13M15.5 5.5v13',
  // Jump ahead (opens the jump sheet): From readings' clock with its arrow turning forward
  jump: 'M20.5 12a8.5 8.5 0 1 1-2.5-6M21 3.5V8h-4.5M12 8v4l3 2',
  // Undo
  undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  // Redo
  redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  // From readings (work backward)
  rewind: 'M3.5 12a8.5 8.5 0 1 0 2.5-6M3 3.5V8h4.5M12 8v4l3 2',
  // Histories tab
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  // Reset a setting, Reset everything
  reset: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4',
  // Show menu
  layers: 'M12 4l9 5-9 5-9-5zM3 14l9 5 9-5',
  // Tests
  gauge: 'M4 16a8 8 0 1 1 16 0M12 16l4-5M6.5 9.5l1 1M12 6.5V8M17.5 9.5l-1 1',
  // Treat, diuretics (ink centred on 12, 12)
  pill: 'M6 13l7-7a3.5 3.5 0 0 1 5 5l-7 7a3.5 3.5 0 0 1-5-5zM9.5 9.5l4 4',
  // Settings
  gear: 'M18.31 10.05L20.8 10.12L20.8 13.88L18.31 13.95L17.84 15.08L19.55 16.9L16.9 19.55L15.08 17.84L13.95 18.31L13.88 20.8L10.12 20.8L10.05 18.31L8.92 17.84L7.1 19.55'
    + 'L4.45 16.9L6.16 15.08L5.69 13.95L3.2 13.88L3.2 10.12L5.69 10.05L6.16 8.92L4.45 7.1L7.1 4.45L8.92 6.16L10.05 5.69'
    + 'L10.12 3.2L13.88 3.2L13.95 5.69L15.08 6.16L16.9 4.45L19.55 7.1L17.84 8.92zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  // Search
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.2-4.2',
  // Figure presets, Advanced physiology
  sliders: 'M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1M15 5v4M9 10v4M17 15v4',
  // Chart
  chart: 'M4 4v16h16M8 15l3.5-4 3 2.5L19 8',
  // Compare
  compare: 'M3.5 5.5h17v13h-17zM12 5.5v13M8.5 10l-2 2 2 2M15.5 10l2 2-2 2',
  // The sinusoid (view and verb): two cell plates with the channel and its red cells between
  sinusoid: 'M3 4h18v4.5H3zM9 4v4.5M15 4v4.5M3 15.5h18V20H3zM9 15.5V20M15 15.5V20M7 12h.01M12 12h.01M17 12h.01',
  // Present tab, presenter view
  projector: 'M3.5 4.5h17v11h-17zM9 20h6M12 15.5V20',
  // Patients tab
  scenario: 'M5 4v5a4 4 0 0 0 8 0V4M9 13v1.5a4 4 0 0 0 8 0v-2M17 8.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  // Profile tab
  activity: 'M3 12h4l2.5-6 4 12 2.5-6H21',
  // Readouts tab
  grid: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
  // Guide
  book: 'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13',
  // Help
  help: 'M9.5 9a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.1 1-1.1 1.8M12 16.5v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  // About, notes, more about a row
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5.5M12 7.5v.01',
  // Privacy
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  // Copy link
  share: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  // Print notes
  print: 'M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z',
  // Import, download
  download: 'M12 4v11M8 11l4 4 4-4M5 20h14',
  // Capture screen
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  // Why
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  // Pressures (labels)
  tag: 'M4 4h8l8.5 8.5-8 8L4 12zM8.5 7.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z',
  // Zoom in, add, more
  plus: 'M12 5v14M5 12h14',
  // Zoom out, less
  minus: 'M5 12h14',
  // Turn the circuit upright
  rotate: 'M4 11h9v9H4zM8 6.5c4.5-2 10 .5 11 6M16.5 10.5l2.5 2.5 2-3',
  // Fit the figure (sized between two bars)
  fit: 'M4 4v16M20 4v16M8 12h8M10.5 9.5L8 12l2.5 2.5M13.5 9.5L16 12l-2.5 2.5',
  // Full screen (the browser's)
  fullscreen: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  // Enlarge a card
  enlarge: 'M14 4h6v6M20 4l-6 6M10 20H4v-6M4 20l6-6',
  // Shrink a card
  shrink: 'M20 4l-6 6M14 5v5h5M4 20l6-6M10 19v-5H5',
  // Close a surface, End talk
  close: 'M6 6l12 12M18 6L6 18',
  // Chosen, done
  check: 'M5 12.5l4.5 4.5L19 7.5',
  // Open a list, Pull down for less
  'chev-down': 'M6 9l6 6 6-6',
  // Next, go in
  'chev-right': 'M9 6l6 6-6 6',
  // Pull up: look closer here
  'chev-up': 'M6 15l6-6 6 6',
  // Previous, and every back: a menu or Treat page, Back to this view, Back to the case
  'chev-left': 'M15 6l-6 6 6 6',
  // Menu
  menu: 'M4 7h16M4 12h16M4 17h16',
  // More views
  more: 'M6 10.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM12 10.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM18 10.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z',
  // Cirrhosis, liver
  liver: 'M3 8.5c3-3 11-3.5 16.5-2.5 1.5.3 1.8 1.8.6 2.8-2.6 2.2-6.5 5.5-10.5 7.6-2.7 1.4-5 .6-6.1-1.6C2.4 12.8 2 10 3 8.5z',
  // A vein (recruited, present, left gastric, short gastric, splenic)
  vessel: 'M12 21v-7.5M12 13.5C12 9 8.5 7 6 3.5M12 13.5c0-3.5 3-6 6-8.5',
  // Heart sliders
  heart: 'M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z',
  // Zones layer
  zones: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z',
  // Lymph layer
  lymph: 'M12 3.5s5 5.4 5 8.8a5 5 0 0 1-10 0c0-3.4 5-8.8 5-8.8zM4 20c2.7-1.5 5.3 1.5 8 0s5.3-1.5 8 0',
  // Collaterals layer
  route: 'M6 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7.5 14.5c1.5-3 3.5-4 5-4.5s3-1 4-2.5',
  // Bile layer (albumin moves to its own tube)
  drop: 'M12 3.5s6 6.2 6 10.3a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5z',
  // Kidney tab (the kidney with its ureter leaving the hilum)
  kidney: 'M11 3.5c-3.9 0-6.5 3.7-6.5 8.5s2.6 8.5 6.5 8.5c2.2 0 3.5-1.4 3.5-3 0-1.6-1.5-2.4-1.5-4v-3c0-1.6 1.5-2.4 1.5-4 0-1.6-1.3-3-3.5-3zM13 12h3.5c1.5 0 2.5 1 2.5 2.5V21',
  // Graft tab, the graft's card and order (the liver, cut down its middle, the right part kept whole)
  graft: 'M12.5 5.6C8.6 5.4 5 6.3 3 8.5 2 10 2.4 12.8 3.4 14.8c1.1 2.2 3.4 3 6.1 1.6l3-1.7zM15.5 14.2V5.7c1.4 0 2.8.1 4 .3 1.5.3 1.8 1.8.6 2.8-1.3 1.1-2.9 3.5-4.6 5.4z',
  // FibroScan (tab and verb)
  fibroscan: 'M9.5 3h5v8a2.5 2.5 0 0 1-5 0zM12 13.5V16M4 20h16M8 17.5c2.7-1.3 5.3-1.3 8 0',
  // Show frame rate
  frames: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9.5h4M4 14.5h4M16 9.5h4M16 14.5h4',
  // A stop's shot line, a stop's other looks (fallback)
  view: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  // Blur effect
  glass: 'M4 4h16v16H4zM8 15l7-7M11 17l6-6',
  // Sharp while moving
  motion: 'M16.5 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM3 8h6M2.5 12h6.5M3 16h6',
  // Gentle tilt
  tilt: 'M9 4h6v16H9zM5 8a7 7 0 0 0 0 8M19 8a7 7 0 0 1 0 8',
  // Depth of field
  aperture: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM14.3 3.3L9.7 11M20.4 8.5h-8.9M18.6 17.5L14 9.8M9.7 20.7l4.6-7.7M3.6 15.5h8.9M5.4 6.5l4.6 7.7',
  // Living fluid
  wave: 'M3 10c3-2 6 2 9 0s6-2 9 0M3 15c3-2 6 2 9 0s6-2 9 0',
  // Device shadows
  shadow: 'M10.5 4h8v8h-8zM10.5 12l-5 7H14l4.5-7',
  // Organ depth
  shade: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM7.5 10a5 5 0 0 1 3-3.2',
  // Organ names (labels)
  letters: 'M3.5 19L8.5 6l5 13M5.4 14.5h6.2M20 12.5V19M17.5 13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  // Keyboard shortcuts
  keyboard: 'M3 6h18v12H3zM6.5 10h1M10.5 10h1M14.5 10h1M8 14h8',
  // Capture this talk
  deck: 'M8 4h12v11H8zM4.5 8v11.5H16M10.5 12.5l2.5-3 2 2.5 1.5-1.5 1.5 2',
  // Touch (Help)
  touch: 'M9 12V5.5a1.5 1.5 0 0 1 3 0V11M12 10.5V9a1.5 1.5 0 0 1 3 0v2M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7l-2.2-3.4a1.5 1.5 0 0 1 2.4-1.8L9 16',
  // Tutorial
  learn: 'M12 5L2.5 9.5 12 14l9.5-4.5zM6.5 11.5V16c3 2.2 8 2.2 11 0v-4.5M21.5 9.5v5',
  // Trials tab
  trials: 'M9.5 3h5M10 3v6l-5 9.5a1.5 1.5 0 0 0 1.3 2.5h11.4a1.5 1.5 0 0 0 1.3-2.5L14 9V3M7.5 15h9',
  // References
  refs: 'M6 3h8.5L19 7.5V21H6zM14.5 3v4.5H19M9 11.5h7M9 15h7M9 18.5h4',
  // Doppler sweep window
  timer: 'M12 7.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM12 11v3l2 1.5M10 3h4M12 3v4.5M18 7l1.5-1.5',
  // Pregnancy (weeks)
  calendar: 'M4 6h16v14H4zM4 10h16M8 3.5v4M16 3.5v4',
  // Restart (play bar)
  restart: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4M10.5 9v6l4.5-3z',
  // Spleen
  spleen: 'M7 19c-3-3-3-9 1-12.5S17 3 19 5.5s-1 5-3.5 6.5c-1.5 1 0 3.5-1.5 5.5S9.5 21 7 19z',
  // Open the lobule view
  'lobule-hex': 'M12 3.5l7.4 4.25v8.5L12 20.5l-7.4-4.25v-8.5zM12 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z',
  // Copy
  copy: 'M9 9h10v11H9zM15 9V5H5v11h4',
  // Case bar: back a stop
  'skip-back': 'M6 5v14M19 5.5v13L9 12z',
  // Case bar: next stop
  'skip-next': 'M18 5v14M5 5.5v13L15 12z',
  // Look closer: the circuit
  'circuit-map': 'M5 7h14M5 17h14M5 7v10M19 7v10',
  // Look closer: the anatomy
  'body-fig': 'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 9h8l-1 6h-2l-1 6-1-6H9z',
  // Stop recording (the menu row and the mark beside the gear)
  stop: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5h5v5h-5z',
  // Record window
  record: 'M3.5 7h11v10h-11zM14.5 10.5l6-3.5v10l-6-3.5z',
  // Show frame breakdown: stacked bars, one per part of the frame
  breakdown: 'M5.5 13H9v7H5.5zM5.5 9H9v4H5.5zM10.5 7H14v13h-3.5zM10.5 4H14v3h-3.5zM15.5 11H19v9h-3.5zM15.5 8H19v3h-3.5z',
  // Stent card rows (owner's T3, 1 Dec 2026): a tube with its width measured, a tube narrowing at its end, a tube pinched in the middle
  'stent-dia': 'M3 5.5H21M3 18.5H21M12 8.5V15.5M9.5 10.5L12 8L14.5 10.5M9.5 13.5L12 16L14.5 13.5',
  'stent-end': 'M3 5.5H15C17 5.5 18 8 21 8M3 18.5H15C17 18.5 18 16 21 16',
  'stent-waist': 'M3 5.5H7.5C10 5.5 10 9.5 12 9.5C14 9.5 14 5.5 16.5 5.5H21M3 18.5H7.5C10 18.5 10 14.5 12 14.5C14 14.5 14 18.5 16.5 18.5H21',
  // Remove, take down
  remove: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h8',
  // Doppler invert display
  invert: 'M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3',
  // Import a file into the app, Choose file (the browser's file dialog: picking a file is an upload; Export keeps download)
  upload: 'M12 15V4M8 8l4-4 4 4M5 20h14',
  // Refresh / Update now: reload the page to the newest build
  refresh: 'M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4',
  // Check for updates: ask the host for the newest build (a cloud with a tick)
  'cloud-check': 'M7 18.5h10a4 4 0 0 0 .6-7.95 5.5 5.5 0 0 0-10.7-.8A4.2 4.2 0 0 0 7 18.5zM9.5 14l2 2 3.5-3.5',
  // Exit full screen (mirrors Enlarge and Shrink: the corners point in)
  'fullscreen-exit': 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  // Complete Book: a shelf of printed chapters (the Guide keeps the open book)
  'book-stack': 'M3.5 4h3.5v16H3.5zM9 4h3.5v16H9zM14.7 5.3l3.4-.9 3 14.3-3.4.9z',
};

/** The stroke every glyph is drawn with (viewBox units of the 24 px grid). */
export const ICON_STROKE = 2.3;
export const hasIcon = (n: string): boolean => Object.prototype.hasOwnProperty.call(ICON_PATHS, n);
