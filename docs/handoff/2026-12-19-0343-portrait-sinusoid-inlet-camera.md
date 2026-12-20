# portrait-sinusoid-inlet-camera

Logged: 19 Dec 2026 3:43 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on an iPhone the Sinusoid view hid the PSVD portal venule: a portrait room between the cards shows about 37 µm of the sinusoid, centred on its middle, and the inlet (throat at -27 µm, venule beyond) sat under the top chart card. The "Narrowed portal venule" name stood over nothing. Mac was fine.
**Fix:** `sinusoidShot(portrait, shortPx, upstreamUm)` moves the camera's middle toward the portal end; `PORTRAIT_UPSTREAM_UM` (21) is used on a portrait screen only while the inlet is the patient's (`SinusoidView.inletWanted`). `cel.sinusoidShotNow` builds it for the slide move, the view button and the phone turn; `followInlet` glides there when the model lands after the slide's move, from rest, the hand's zoom and pan kept. Healthy patients, landscape screens and the dive's aim are unchanged.
**Proof (headless, SwiftShader, not a device):** iPhone frames before and after, and Mac after, in `/mnt/project-files/psvd-sinusoid-views-19dec/`. Mac pixels differ only by moving cells. `tests/scene-sinusoid-portrait.test.ts`.
**To test:** iPhone, Presinusoidal PH, venule slide Next Next, and the next slide: the venule narrows between the cards into the sinusoid.
