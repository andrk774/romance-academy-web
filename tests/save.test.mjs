import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('quota failure preserves last successful timestamp and allows retry', () => {
  const storage = new Map();
  let full = false;
  const app = {
    RAEngine: {fresh: () => ({savedAt:null, day:1})}, RAWorld: {fresh: () => ({})}, RA_STORY: {},
    L: text => text.split('|')[0].split('~'), T: text => text.split('|')[0],
    document: {getElementById: () => ({})},
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem(key, value) {
        if (full) throw new DOMException('full', 'QuotaExceededError');
        storage.set(key, value);
      },
    },
    messages: [],
  };
  const source = readFileSync(new URL('../dist/app.js', import.meta.url), 'utf8');
  runInNewContext(source + '\nrenderHUD = () => {}; toast = message => messages.push(message); globalThis.state = s;', app);
  const key = 'ra7.web.save.v1', stamp = '2020-01-01T00:00:00.000Z';
  app.state.savedAt = stamp;
  storage.set(key, JSON.stringify(app.state));
  const previous = storage.get(key);
  app.state.day++;
  full = true;
  app.save();
  assert.equal(app.state.savedAt, stamp);
  assert.equal(storage.get(key), previous);
  assert.equal(app.messages.length, 1);
  full = false;
  app.save();
  assert.notEqual(app.state.savedAt, stamp);
  assert.equal(JSON.parse(storage.get(key)).savedAt, app.state.savedAt);
  assert.equal(JSON.parse(storage.get(key)).day, 2);
});
