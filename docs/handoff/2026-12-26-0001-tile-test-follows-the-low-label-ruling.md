# Tile test follows the Low label ruling

- **What was wrong.** `tests/tiles.test.ts` still expected the encephalopathy bar to read Low under 0.2; his 25 Dec ruling (under 0.35) arrived with the engine pin, and no gate had run this file since.
- **How it was fixed.** The test records the ruled 0.35 edge for that one tile.
- **How to test.** `node --test tests/tiles.test.ts`.
- Pushed, not yet seen.
