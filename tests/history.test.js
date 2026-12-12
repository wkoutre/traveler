import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navDirection, createForward } from '../extension/src/history.js';

test('Cmd/Ctrl+[ and ] go back and forward; other keys do not', () => {
  assert.equal(navDirection({ type: 'keydown', key: '[', metaKey: true }), 'back');
  assert.equal(navDirection({ type: 'keydown', key: ']', ctrlKey: true }), 'forward');
  assert.equal(navDirection({ type: 'keydown', key: 'ü', code: 'BracketLeft', metaKey: true }), 'back');
  assert.equal(navDirection({ type: 'keydown', key: '[' }), null);
  assert.equal(navDirection({ type: 'keydown', key: '{', code: 'BracketLeft', metaKey: true, shiftKey: true }), null);
  assert.equal(navDirection({ type: 'keydown', key: '[', metaKey: true, altKey: true }), null);
  assert.equal(navDirection({ type: 'keydown', key: 'k', metaKey: true }), null);
});

test('mouse side buttons go back and forward', () => {
  assert.equal(navDirection({ type: 'mouseup', button: 3 }), 'back');
  assert.equal(navDirection({ type: 'mousedown', button: 4 }), 'forward');
  assert.equal(navDirection({ type: 'mouseup', button: 0 }), null);
  assert.equal(navDirection({ type: 'mouseup', button: 1 }), null);
});

test('Forward reopens pages left by Back, newest first, until cleared', () => {
  const f = createForward();
  f.left('confirm');
  f.left('tabs');
  assert.equal(f.size, 2);
  assert.equal(f.next(), 'tabs');
  f.clear();
  assert.equal(f.next(), undefined);
  f.left(undefined);
  assert.equal(f.size, 0);
});
