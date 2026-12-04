// Words the 3D shell says that are not in the 2D inventory's tables, each with its source. Two kinds: the 2D app's own toasts and notes (copied from the file and
// function named beside them; tests/shell-words.test.ts keeps them against the 2D source when PPS_2D_REPO points at a checkout), and the 3D app's own few
// lines (the view or feature that is not in the 3D app yet). No clinical wording here.

/** 2D: src/ui/main.js openDeepLink (rewritten in the app's voice, 22 Nov: see tests/voice.test.ts) */
export const noPatientCalled = (id: string) => `There’s no patient called “${id.slice(0, 60)}”. Choose one from Patients.`;
/** 2D: src/ui/main.js settle() */
export const SETTLED = 'Settled to equilibrium.';
/** 2D: src/ui/keyboard.js ([ and ]) */
export const speedToast = (lapse: boolean, long: string, v: number) => (lapse ? `Time-lapse ${long}` : `Speed ${v}×`);
/** 2D: src/ui/keyboard.js (L) */
/** The lens button where the view draws one lens only: the button is dimmed and a press says why (3 Dec review 06 B-21). */
export const lensToast = (name: string, note: string) => `Colored by ${name.charAt(0).toLowerCase()}${name.slice(1)}. ${note}.`;
/** 2D: src/ui/palette.js */
export const noMatch = (q: string) => (q ? `Nothing matches “${q}”.` : 'No commands yet.');
export const NO_MATCH_HELP = 'Try a vessel (“portal vein”), a patient, a presentation or a treatment (“tips 8”).';
/** 2D: src/ui/main.js fullscreenControl() */
export const FULLSCREEN = { enter: 'Enter full screen', exit: 'Exit full screen', hint: 'Hide the browser bars (Esc leaves)', iphone: 'For full screen on iPhone: Share › Add to Home Screen.' } as const;
/** 2D: src/ui/main.js resetEverything() */
export const RESET = { title: 'Reset everything?', body: 'This clears the timeline, your comparisons and every change, then starts again with a healthy patient. Your settings stay as they are.', cancel: 'Cancel', go: 'Reset and reload' } as const;

// ---- the 3D app's own lines -------------------------------------------------------------------------------------------------
/** A view or feature the 3D app does not have yet (the control is there, as in the 2D app; it says so when tapped). */
export const notYet = (what: string) => `${what} isn’t in the 3D version yet.`;
/** No WebGL 2 (NoWebGL.tsx). A browser whose graphics were switched off after a driver fault gets them back on restart, so that comes first, with Reload (4 Dec review E-05). */
export const NO_WEBGL = {
  title: 'This browser can’t draw the figure',
  body: 'The simulator needs WebGL 2. Quit and reopen the browser, then reload. If that doesn’t help, open it in a current Safari, Chrome, Edge or Firefox, or on another device.',
  reload: 'Reload',
} as const;
/** The engine could not start (src/main.tsx, BootCrash.tsx). 2D says "The model stopped. Reload, or restart this patient." once it runs; at start there is no patient to restart. */
/** Figure menu > Image: the figure as a picture (figure-image-dom.ts). */
export const FIGURE_IMAGE = { section: 'Image', copy: 'Copy figure', copyHint: 'As a picture, with its labels', save: 'Save figure', saveHint: 'A PNG file', copied: 'Figure copied, labels included.', saved: 'Figure saved', failed: 'Couldn’t make a picture of the figure. Try again in a moment.' } as const;
/** Settings > Capture screen (ui/capture/capture.ts): one picture of the whole screen, for troubleshooting.
 *  The notes name the button beside them, never "Tap" or "Click": one sentence for a Mac and a phone (4 Dec review E-17). */
export const CAPTURE = {
  row: 'Capture screen', hint: 'One picture of everything on screen, with the build, the time and the settings behind it',
  title: 'Portal pressure simulator capture',
  saved: 'Capture saved. Copy link to this view reopens it exactly.', shared: 'Capture shared. Copy link to this view reopens it exactly.',
  notShared: 'Nothing was sent. Copy link to this view reopens it exactly.', ready: 'Capture ready to share.',
  share: 'Share', copyLink: 'Copy details', linkCopied: 'Copied: what this is and the link that reopens this exact view.', linkFailed: 'Couldn’t copy the link from here.',
  failed: 'Couldn’t capture the screen. Try again in a moment.',
  deckRow: 'Capture this deck', deckHint: 'Every slide of this talk as pictures, with a contact sheet',
  stop: 'Stop', save: 'Save', deckStart: 'Capturing every slide of this talk. Stop keeps what’s done.', deckStopping: 'Stopping after this slide.',
  deckProgress: (n: number, total: number) => `Capturing slide ${Math.min(n + 1, total)} of ${total}. Stop keeps what’s done.`,
  deckDone: (n: number, stopped: boolean) => `${stopped ? 'Stopped. ' : ''}${n} slide${n === 1 ? '' : 's'} captured, with a contact sheet, ready to save.`,
} as const;
/** Settings > Record window (ui/capture/record.ts): a video of this window, saved when it is stopped. Shown only where the browser can share a window and write video. */
export const RECORD = {
  row: 'Record window', hint: 'A video of this window, saved when you stop it', stopRow: 'Stop recording', stopHint: 'Stop and save the video', savingRow: 'Saving the video…',
  stopButton: 'Stop recording',
  saved: 'Recording saved.', failed: 'Couldn’t record the window. Try again in a moment.',
} as const;
export const BOOT_CRASH = { title: 'The simulator didn’t start', body: 'The model didn’t load, and reloading usually fixes it.', reload: 'Reload' } as const;
/** The app-level safety net (AppBoundary.tsx): a render error outside a card never blanks the app. */
export const APP_CRASH = {
  title: 'Something went wrong', body: 'Reload and you’ll be back where you were.',
  figureTitle: 'The figure stopped drawing', figureBody: 'Everything else still works. Reload to bring it back, right where you left off.',
  engineTitle: 'The model stopped', engineBody: 'The figure isn’t following the patient now. Reload to pick up where you were.',
  reload: 'Reload', copy: 'Copy details', copied: 'Copied',
} as const;
/** The figure's graphics context was lost after the first picture (scene/context-loss.ts, ContextNote.tsx). */
export const GL_LOSS = { redrawing: 'Redrawing the figure…', stuck: 'The figure couldn’t be redrawn. Reload to bring it back.', reload: 'Reload' } as const;
/** A data file the figure draws from did not load, even after the one more try (scene/file-loss.ts, ContextNote.tsx): said in plain words, with Reload. */
export const FILE_LOSS = {
  organs: 'The organs didn’t load, so the figure is showing without them. Reload to bring them back.',
  art: 'The fine detail on the organs didn’t load. Reload to bring it back.',
} as const;
/** The quiet note when the app is left broken by errors no boundary sees (ErrorNote.tsx, boot/crash-net.ts). */
export const ERROR_NOTE = { text: 'Something small went wrong in the background. You can keep going, or reload to be safe.', reload: 'Reload', copy: 'Copy details', copied: 'Copied', keep: 'Keep going', send: 'Send report' } as const;

/** 2D: src/ui/timeline.js (titles of the play bar's controls) */
export const PLAY_TITLES = {
  playPause: 'Play / pause (Space)', speed: 'Playback speed', ffwd: 'Fast forward', restart: 'Restart this patient',
  chart: 'Chart: the patient\u2019s course as a story, and what to graph over time', compare: 'Freeze this moment and compare the live model with it (P)', stopCompare: 'Stop comparing',
} as const;
/** 2D: src/ui/main.js ZOOM_TITLES (the sinusoid reads other words) */
export const ZOOM_TITLES = { in: 'Zoom in (or scroll / pinch)', out: 'Zoom out', fit: 'Fit the figure to the view (0)' } as const;
/** In the sinusoid, Zoom out and Fit leave for the lobule (view-actions.ts refitFigure, zoomFigure), so they say so (07-interactions I-15) */
export const SILENT = {
  flip: 'A switches between Anatomy and Circuit. Use the view pill to leave this view.',
  sinusoidIn: 'This is as close as the figure goes.',
  held: 'The camera is moving. Zoom again when it stops.',
} as const;
export const ZOOM_SINUSOID = { label: 'Back to the lobule', out: 'Back to the lobule (−)', fit: 'Back to the lobule (0)' } as const;

/** Flow marks A to D (the owner picks one after trying them; the scene reads the setting). 3D only. */
export const PATIENT_FAILED = 'That patient didn’t load. Try again, or choose another from Patients.';
/** 2D: src/ui/main.js sendFeedback() */
export const FEEDBACK = {
  subject: 'Portal Pressure Simulator feedback', ask: 'What happened, and what did you expect to happen?', keep: 'Please keep these details:',
  /** after the draft was handed over: the words follow what happened (4 Dec review E-16), never "your email app has it" when none opened */
  opened: 'Your email app has the short report. Want the full one too?', copyFull: 'Copy full report',
  /** when the page kept focus: no claim either way (a mail app can open without taking focus), only the way to send it without one */
  noApp: 'No email draft? Copy the report and the address, then paste them into any email.', copyAll: 'Copy report',
  copied: 'Full report copied. Paste it below your message.', copiedAll: 'Report copied, with the address to send it to.', copyFailed: 'Couldn’t copy it from here.',
} as const;

/** The author, as the menu credits him (2D src/version.js) and as the lecture notes name him under each talk's title. */
export const AUTHOR = 'Mohammad Almeqdadi, MD';
/** The corner credit of the 2D page (index.html, `.stage-credit`); every printed page of the lecture notes carries it. */
export const CREDIT = `© 2026 ${AUTHOR}`;

/** The feedback address, from the build (VITE_FEEDBACK_EMAIL), never from the source; empty when the build has none.
 *  Here, not in feedback.ts, so the crash note can ask without loading the draft builder. */
export const feedbackEmail = (): string => String(import.meta.env?.VITE_FEEDBACK_EMAIL ?? '');
