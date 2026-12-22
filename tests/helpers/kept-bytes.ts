// How many bytes of typed arrays stay alive with what a call returns, after garbage collection (a closure can hold far more than it reads).
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';

setFlagsFromString('--expose-gc');
const gc = runInNewContext('gc') as () => void;
const settled = async (): Promise<number> => {
  for (let i = 0; i < 4; i++) { gc(); await new Promise((ok) => setImmediate(ok)); }
  return process.memoryUsage().arrayBuffers;
};

export async function keptBytes<T>(make: () => T): Promise<{ bytes: number; held: T }> {
  const before = await settled(), held = make();
  return { bytes: (await settled()) - before, held };
}
