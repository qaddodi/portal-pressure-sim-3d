# The figure fills the room right of the cards on a wide screen (Mohammad, 4 Dec 2026)

**His words:** "the space available here is way more than used; should use the right space too you know what i mean? this is on a mac wide monitor external display" (screenshot: a 1913 x 1019 Mac display, Variceal bleed 3, "The varix ruptures"). On the card he chose **"Figure fills the free room"**: the cards stay on the left, the camera centres each slide's subject in all the room right of the cards and zooms in to fill it. Nothing cropped, nothing under the pill, the scope inset or the © line.

**Reference:** `/mnt/project-files/wide-room-4dec/before-after-1913.png` (node wireframes, before and after).

## Root cause (measured)
On a wide screen the pill and the lens key beside it stand in the lower right corner of the room right of the cards. The planner treated them as a blocker, so the room became ONE rectangle: the column left of the pill (full height) or the band above it. A subject taller than about 1.4 wide took the column, and the camera centred it there: at 1913 x 1019 with the lens key showing, 203 of 514 slides stood 300 px left of the middle of the space right of the cards (Variceal bleed 3: centre x 947, the space's middle 1247), and the right 600 px stood empty. 21:9 (2560 x 1080): 407 of 514.

## Traits (built)
- Mac and iPad on its side: the room is the whole space right of the cards, top to foot (`plan.ts` `glassWide`). The pill and lens key are glass on it (GLASS_AIR: 40 px either side, 16 above), as on a phone on its side.
- **His pick 4 Dec, "Centred, full size, behind glass":** the subject stands centred across that whole room at full size; its unnamed parts may pass behind the frosted pill. A labelled station never stands under the pill: the phone's nudge (`camera/room.ts` `glassRoom`) pans the picture up, then backs off, only as far as a station needs.
- Nothing cropped at the sides: the subject's box stays inside the room across.
- Size against before (every slide, every wide size, with and without the lens key): never smaller; larger on 142 to 286 of 514 slides by screen, up to 17 % (21:9). 6168 slide views measured: 6103 at full fill, 55 nudged up for a station, none smaller.
- Phones (iPhone 18 Pro and Pro Max, upright and sideways) unchanged: rooms identical on all 514 slides.
- The scope inset follows its ring on the figure (placeLens), so it moves with the picture.

## Pinned
`tests/wide-figure-fills-room.test.ts` (every slide of every talk, 1440 x 900, 1728 x 1117, 1920 x 1080, 1913 x 1019, 2560 x 1080, iPad 1180 x 820 on its side, with and without the lens key).

## Rejected
- "Centred, a little smaller" (built first, b5e7e3516): tall subjects shrank up to 9 % so their box cleared the pill.
- "Full size, off centre": the subject slides left only as far as the pill needs (close to before).
Pushed, not yet seen.
