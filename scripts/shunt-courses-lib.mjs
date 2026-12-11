// What scripts/gen-shunt-courses.mjs and tests/shunt-courses.test.ts share: the organs as meshes, the jobs, and the signature of everything a course is laid from
// (the organ meshes, the drawn vessels, each end's vein and solid stretch, and the router's own source). The generated table carries it; the test fails when it no longer matches.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
globalThis.location ??= { search: '', pathname: '/', hostname: 'localhost' };

/** The organ meshes the figure draws, as plain arrays. */
export async function organMeshes() {
  const { organsReady, setOrganData, ORGAN_MESHES, ORGAN_IDS } = await import(new URL('src/scene/organs/meshes.ts', root).href);
  const b = readFileSync(new URL('public/anatomy/organs.bin', root));
  setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  await organsReady;
  return ORGAN_IDS.map((id) => {
    const g = ORGAN_MESHES[id]();
    return { id, pos: g.getAttribute('position').array, index: g.getIndex().array };
  });
}

/** The jobs and the vessels, and the signature of all a course depends on. */
export async function shuntInputs() {
  const { shuntJobs, routeVessels } = await import(new URL('src/scene/circuit/route/shunt-jobs.ts', root).href);
  const jobs = shuntJobs(), vessels = routeVessels();
  const h = createHash('sha256');
  h.update(readFileSync(new URL('public/anatomy/organs.bin', root)));
  for (const f of ['src/scene/circuit/route/shunt-router.ts', 'src/scene/circuit/route/organ-field.ts', 'scripts/gen-shunt-courses.mjs']) h.update(readFileSync(new URL(f, root)));
  const r5 = (x) => Math.round(x * 1e5);
  h.update(JSON.stringify(jobs));
  h.update(JSON.stringify(vessels.map((v) => [v.id, r5(v.radius), v.pts.map((p) => p.map(r5))])));
  return { jobs, vessels, sig: h.digest('hex').slice(0, 16) };
}
