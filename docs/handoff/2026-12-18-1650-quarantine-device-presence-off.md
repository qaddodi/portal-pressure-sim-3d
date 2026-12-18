# Quarantine entry for device-presence removed

The Sinusoid inlet thread's later push (b183c1cbd) put the inlet on an empty mesh, so `tests/device-presence.test.ts` passes again at the tip. The entry I added with the engine pin is taken out.

To test: `node --test tests/device-presence.test.ts tests/pre-push-gate.test.ts`. Pushed, not yet seen.
