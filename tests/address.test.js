import test from 'node:test';
import assert from 'node:assert/strict';
import { maybeFile, typedAddress } from '../extension/src/address.js';

test('domains open over https', () => {
  for (const text of ['example.com', 'example.com/x?q=1', 'www.bbc.co.uk', 'münchen.de', 'пример.рф', 'a.xn--p1ai', 'readme.md']) {
    assert.equal(typedAddress(text), `https://${text}`, text);
  }
});

test('this machine, IP addresses and other ports open over http', () => {
  for (const text of ['localhost', 'localhost:3000', 'localhost:3000/a/b', '192.168.1.1', '127.0.0.1:8080/x', 'example.com:8080']) {
    assert.equal(typedAddress(text), `http://${text}`, text);
  }
  assert.equal(typedAddress('example.com:443/x'), 'https://example.com:443/x');
});

test('a full address is kept as typed', () => {
  assert.equal(typedAddress('http://intranet/x'), 'http://intranet/x');
  assert.equal(typedAddress('https://a.test'), 'https://a.test');
});

test('versions, file names and words are not addresses', () => {
  for (const text of ['v1.2', '1.5', '3.14.1', 'node.js', 'report.pdf', 'e.g', 'zoom in', 'hello', 'a..com', '.com', 'example.', '999.1.1.1', 'me@example.com', 'https://', 'localhost:99999']) {
    assert.equal(typedAddress(text), null, text);
  }
});

test('only an address that could be a file name gives way to a tab of that name', () => {
  for (const text of ['readme.md', 'run.sh', 'README.MD']) assert.equal(maybeFile(text), true, text);
  for (const text of ['x.com', 'amazon.com', 'a.md/x', 'node.js']) assert.equal(maybeFile(text), false, text);
});
