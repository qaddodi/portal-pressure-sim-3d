// new-feature: src/ui/deck/remote
// The iPhone remote of a talk (docs/approved/lecture-remote.md): the code in the join card, the hello each side proves itself by, and the shape of every message on the line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  newCode, remoteUrl, codeOf, seal, unseal, helloFrom, fingerprintOf, phoneMsg, macMsg, pieces, joiner, picturePoint, noticeOf, PIECE, PROTOCOL,
} from '../src/ui/deck/remote/remote-wire.ts';
import { codePath } from '../src/ui/deck/remote/remote-code.ts';
import { withoutAddresses } from '../scripts/library-addresses.mjs';
import { strayAddresses } from '../scripts/dist-addresses.mjs';

test('the code travels after the # of the address, and reads back; anything else is no code', () => {
  const c = newCode();
  const url = remoteUrl('https://example.test/app/?script=hvpg#x', c);
  assert.ok(url.startsWith('https://example.test/app/?remote#'), url);
  assert.deepEqual(codeOf(new URL(url).hash), c);
  for (const bad of ['', '#', `#${c.room}`, `#${c.room}.${c.key}.more`, `#${c.room}.short`, `#UPPER.${c.key}`]) assert.equal(codeOf(bad), null, bad);
  assert.notEqual(newCode().key, c.key);
});

test('the join card\'s code is a square path with a quiet border', async () => {
  const c = await codePath(remoteUrl('https://example.test/', newCode()));
  assert.ok(c.n > 25 && c.d.startsWith('M'), String(c.n));
});

test('a hello is believed only when sealed with the code, from the named side, and naming the certificate the line itself shows', async () => {
  const c = newCode(), fp = fingerprintOf('v=0\r\na=fingerprint:sha-256 ab:cd:ef\r\n');
  assert.equal(fp, 'AB:CD:EF');
  const proof = await seal(c, { side: 'phone', v: PROTOCOL, who: 'me', fp });
  assert.equal((await helloFrom(c, 'phone', proof, fp))?.who, 'me');
  assert.equal(await helloFrom(c, 'mac', proof, fp), null, 'a phone\'s hello sent back to it is no Mac\'s');
  assert.equal(await helloFrom(c, 'phone', proof, '11:22'), null, 'another certificate: something stands between');
  assert.equal(await helloFrom(newCode(), 'phone', proof, fp), null, 'another code');
  assert.equal(await helloFrom(c, 'phone', 'junk', fp), null);
  assert.equal(await helloFrom(c, 'phone', proof, ''), null);
  assert.equal(await unseal(c, `${proof.slice(0, -2)}xx`), null, 'a changed message');
});

test('the Mac takes only the phone\'s known messages, with places inside the window', () => {
  assert.deepEqual(phoneMsg({ t: 'next', extra: 1 }), { t: 'next' });
  assert.deepEqual(phoneMsg({ t: 'go', i: 4 }), { t: 'go', i: 4 });
  assert.deepEqual(phoneMsg({ t: 'pt', x: 0, y: 1, n: 2 }), { t: 'pt', x: 0, y: 1, n: 2 });
  assert.deepEqual(phoneMsg({ t: 'lift', n: 2 }), { t: 'lift', n: 2 });
  for (const bad of [null, 'next', {}, { t: 'eval' }, { t: 'go' }, { t: 'go', i: -1 }, { t: 'go', i: 1.5 }, { t: 'pt', x: 2, y: 0, n: 1 }, { t: 'pt', x: 0, y: 0 }, { t: 'lift' }, { t: 'hello' }]) {
    assert.equal(phoneMsg(bad), null, JSON.stringify(bad));
  }
});

test('the phone shows only a whole, well-shaped message from the Mac', () => {
  const s = { n: 18, i: 3, beat: 0, beats: 2, minutes: 20, ms: 5000, title: 't', say: 's', ask: '', next: null, black: false };
  assert.deepEqual(macMsg({ t: 'talk', s }), { t: 'talk', s });
  for (const bad of [{ t: 'talk' }, { t: 'talk', s: { ...s, i: 18 } }, { t: 'talk', s: { ...s, say: 4 } }, { t: 'list', name: 'x', items: [{}] }, { t: 'pic', id: 1, i: 2, n: 2, d: '' }]) {
    assert.equal(macMsg(bad), null, JSON.stringify(bad));
  }
  assert.deepEqual(macMsg({ t: 'busy' }), { t: 'busy' });
});

test('a picture cut into pieces comes back whole; a newer one drops an unfinished one', () => {
  const data = 'x'.repeat(PIECE * 2 + 7), join = joiner(), cut = pieces(1, data);
  assert.equal(cut.length, 3);
  assert.ok(cut.every((m) => JSON.stringify(m).length < 16300), 'every piece fits one channel message');
  assert.equal(cut.map((m) => join(m as never)).at(-1), data);
  const half = joiner();
  half(pieces(2, data)[0] as never);
  assert.equal(half(pieces(3, 'abc')[0] as never), 'abc');
});

test('a finger on the picture is a place on the Mac\'s window from 0 to 1, held inside it', () => {
  const box = { left: 16, top: 100, width: 370, height: 231 };
  assert.deepEqual(picturePoint(box, 201, 215.5), { x: 0.5, y: 0.5 });
  assert.deepEqual(picturePoint(box, 0, 999), { x: 0, y: 1 });
  assert.deepEqual(picturePoint({ left: 0, top: 0, width: 0, height: 0 }, 5, 5), { x: 0, y: 0 });
});

test('the connection library is bundled without the address in its error text, which would stop the deploy', () => {
  const file = fileURLToPath(new URL('../node_modules/peerjs/dist/bundler.mjs', import.meta.url));
  const code = readFileSync(file, 'utf8'), out = withoutAddresses(code, file);
  assert.ok(strayAddresses(code).length > 0, 'the library no longer carries one: drop scripts/library-addresses.mjs');
  assert.deepEqual(strayAddresses(out ?? ''), []);
  assert.equal(withoutAddresses(code, '/app/src/own.ts'), null, 'an address in the app\'s own words is never hidden: it must stop the build');
});

test('the phone never waits under "connecting" for good: a talk that ended, or a computer not reached, is said', () => {
  assert.equal(noticeOf(true, 'on', false, true), 'ended');
  assert.equal(noticeOf(true, 'failed', false, false), 'failed');
  assert.equal(noticeOf(true, 'connecting', false, false), 'connecting');
  assert.equal(noticeOf(true, 'failed', true, false), null, 'a talk already on the phone stays on it');
  assert.equal(noticeOf(false, 'connecting', false, false), 'code');
});
