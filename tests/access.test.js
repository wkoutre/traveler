import test from 'node:test';
import assert from 'node:assert/strict';
import { requestAccess, hasAccess, detailsUrl } from '../extension/src/access.js';

const api = (request, contains = async () => false) => ({
  runtime: { id: 'abc' },
  permissions: { request, contains },
});

test('a granted request reports granted, a refused one denied', async () => {
  assert.equal(await requestAccess(api(async () => true), 50), 'granted');
  assert.equal(await requestAccess(api(async () => false), 50), 'denied');
});

test('asks for websites only', async () => {
  let asked;
  await requestAccess(api(async (p) => ((asked = p), true)), 50);
  assert.deepEqual(asked, { origins: ['http://*/*', 'https://*/*'] });
});

test('a slow answer calls onSlow but still waits for the real answer', async () => {
  let slow = false;
  const late = () => new Promise((resolve) => setTimeout(() => resolve(true), 120));
  assert.equal(await requestAccess(api(late), 30, () => (slow = true)), 'granted');
  assert.equal(slow, true, 'the hint showed while the prompt was still up');
});

test('a fast answer never calls onSlow', async () => {
  let slow = false;
  await requestAccess(api(async () => false), 50, () => (slow = true));
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(slow, false);
});

test('a request that throws also sends the user to the manual route', async () => {
  assert.equal(await requestAccess(api(async () => { throw new Error('nope'); }), 50), 'no-prompt');
});

test('access and the extension page', async () => {
  assert.equal(await hasAccess(api(null, async () => true)), true);
  assert.equal(await hasAccess(api(null, async () => { throw new Error('x'); })), false);
  assert.equal(detailsUrl(api(null)), 'chrome://extensions/?id=abc');
});
