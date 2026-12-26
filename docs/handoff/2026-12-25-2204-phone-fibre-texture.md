# phone fibre texture

Logged: 25 Dec 2026 10:04 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Lobule's strand texture (4096 x 2048 with its levels, about 45 MB on the chip) was the largest one it held,
on phones whose width never showed its top level. His card, 26 Dec: "Halve it".
**Fix:** a phone's painting is asked with `halfStrands`, and the worker hands over the strands from their first lower level
(`mip-chain.ts dropTop`): about 11 MB. iPads and Macs are unchanged. Headless pictures at 402 x 874, healthy and
decompensated cirrhosis, normal view to deep pinch: only the moving drops and live numbers differ.
**To test:** `node --test tests/plate-runner.test.ts`; on a phone, Lobule view, pinch into the fibres in each stain.
