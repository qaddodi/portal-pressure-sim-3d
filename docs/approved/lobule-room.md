# Lobule plate and strand textures: the room is kept

Ruling (Mohammad, 4 Dec 2026, "Do all 3"): the retired plate and strands textures are kept, with their GPU storage, and the next picture of the same size is laid in them. About 65 MB is held while the Lobule is up. This overrides his 3 Dec 7:09 PM ruling ("keep it, once, while still. No spare room"), which came from the 126 ms `texStorage2D` for the 4096 x 2048 strands.

- Code: `Lobule3D.retire` / `newPlateTexture` / `emptyPool` (src/scene/micro3d/lobule3d.ts). Three allocates storage only for a source it has not sent before (`allocateMemory`, WebGLTextures.js)(three 0.187, line `const allocateMemory = ( sourceProperties.__version === undefined ) || ...`: re-read it when three is upgraded).
- Let go as before: `releaseRasters` (the Lobule away for LOBULE_RELEASE_MS) and `dispose` empty the pool.
- The first plate of a session still makes its room once (in the idle slot).
- Not changed: the pictures, the crossfade, the bands, the look.

Also 4 Dec: the first plate is asked at the start of the priming (tests/lobule-plate-asked-early.test.ts); the splash's compile share is .84 (was .90) so the first draw's block has a tenth of the bar to travel; ?perf names the parts of "scene micro".
