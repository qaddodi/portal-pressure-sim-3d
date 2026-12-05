// The daily picture check's fixed states (owner, 5 Dec 2026: "one headless run a day, about 60 fixed pictures, iPhone, iPad, Mac, light and dark, that flag what changed").
// Ten scenes, each on three sizes in Light and Dark: 60 named pictures. Pure and dependency-free, so the node script (scripts/daily-check.mjs), the page (daily-stage.ts) and a
// node test read the one list. The names are the PNG names and never change meaning: a scene that is changed is a new name, so a picture is only ever compared with its own past.
//
//   dailyId(scene, look, device)   'tests-half.dark.iphone'  (also the PNG's name)
//
// The page opens once per size (Dark is the same page with its look changed in place)
// (`?capture&look=<look>&preset=healthy&chevrons=0`: the look board's own address, the model paused, the chevrons off) and walks the
// scenes in place, in this order, through `window.__look.stage(scene)`.

export interface DailyScene {
  id: string;
  /** what the picture shows, in words, for the contact sheet */
  title: string;
  /** the patient the scene stands on (a case or a chart opens its own patient) */
  preset: string;
}

export const DAILY_SCENES: readonly DailyScene[] = Object.freeze([
  { id: 'free-healthy', title: 'Free play, Healthy, nothing open', preset: 'healthy' },
  { id: 'talk-two-cards', title: 'A talk slide with its two cards (The circuit, slide 4 of 12: a meal)', preset: 'healthy' },
  { id: 'tests-half', title: 'Tests open at Half (Pressures), decompensated cirrhosis', preset: 'cirr-decomp' },
  { id: 'treat', title: 'Treat open, decompensated cirrhosis', preset: 'cirr-decomp' },
  { id: 'case-stop', title: 'A case at a stop with its card (Ascites case, stop 4)', preset: 'healthy' },
  { id: 'menu', title: 'The menu on Present', preset: 'healthy' },
  { id: 'settings', title: 'Settings', preset: 'healthy' },
  { id: 'chart', title: 'A chart (Ascites case, See as a chart)', preset: 'healthy' },
  { id: 'gastric', title: 'Tests, Endoscopy, the stomach retroflexed (gastric varix)', preset: 'gastric-varix' },
  // (last: the Lobule is made once a page and takes up to 15 minutes on a software GPU (an upright iPad at 2x, 5 Dec); it starts with the first scene and has the others' time)
  { id: 'lobule-stain', title: 'The Lobule stained with Trichrome, decompensated cirrhosis', preset: 'cirr-decomp' },
]);

export interface DailyDevice { id: string; label: string; w: number; h: number; dpr: number; touch: boolean; phone: boolean }
/** The three sizes (owner's brief: iPhone 390x844, iPad upright, Mac 1440x900). */
export const DAILY_DEVICES: readonly DailyDevice[] = Object.freeze([
  { id: 'iphone', label: 'iPhone', w: 390, h: 844, dpr: 2, touch: true, phone: true },
  { id: 'ipad', label: 'iPad upright', w: 820, h: 1180, dpr: 2, touch: true, phone: false },
  { id: 'mac', label: 'Mac', w: 1440, h: 900, dpr: 1, touch: false, phone: false },
]);
export const DAILY_LOOKS: readonly ('light' | 'dark')[] = Object.freeze(['light', 'dark']);

export const dailyId = (scene: string, look: string, device: string): string => `${scene}.${look}.${device}`;

/** Every picture, in the order the run takes them: by size, then look (one page load each), then scene. */
export const DAILY_STATES: readonly { id: string; scene: DailyScene; look: string; device: DailyDevice }[] = Object.freeze(
  DAILY_DEVICES.flatMap((device) => DAILY_LOOKS.flatMap((look) => DAILY_SCENES.map((scene) => ({ id: dailyId(scene.id, look, device.id), scene, look, device })))),
);

export const sceneOf = (id: string): DailyScene | undefined => DAILY_SCENES.find((s) => s.id === id);
