// @ts-check
// A library's own words can carry a contact address, and the build refuses to ship one (scripts/dist-addresses.mjs): it is re-said as the library is bundled.
import { strayAddresses } from './dist-addresses.mjs';

/** The libraries known to carry one: PeerJS, in the help text of one of its errors. A new library with an address still stops the build. */
const CARRIERS = /[\\/]node_modules[\\/]peerjs[\\/]/;

/** `code` with every address said as "its makers", or null when this module is left as it is. */
export function withoutAddresses(/** @type {string} */ code, /** @type {string} */ id) {
  if (!CARRIERS.test(id)) return null;
  return strayAddresses(code).reduce((out, address) => out.split(address).join('its makers'), code);
}

/** @returns {import('vite').Plugin} */
export function libraryAddresses() {
  return { name: 'library-addresses', apply: 'build', transform: (code, id) => {
    const out = withoutAddresses(code, id);
    return out === null || out === code ? null : { code: out, map: null };
  } };
}
