import test from 'node:test';
import assert from 'node:assert/strict';
import { tempDir } from './helpers.js';
import { compareVersions, checkForUpdate, dismissUpdate } from '../src/app/updates.js';

test('confronto delle versioni', () => {
  assert.ok(compareVersions('1.0.1', '1.0.0') > 0);
  assert.ok(compareVersions('v1.10.0', '1.9.9') > 0);
  assert.equal(compareVersions('1.0.0', 'v1.0.0'), 0);
  assert.ok(compareVersions('0.9.0', '1.0.0') < 0);
});

test('controllo aggiornamenti: avviso, cache di un giorno, «non ora», offline', async () => {
  const userData = await tempDir();
  let calls = 0;
  const release = { tag_name: 'v1.1.0', html_url: 'https://github.com/canardu1/open-scorm-studio/releases/tag/v1.1.0', body: 'novità' };
  const fetchJson = async () => { calls += 1; return release; };
  const t0 = Date.UTC(2026, 11, 7);
  const update = await checkForUpdate({ currentVersion: '1.0.0', userData, fetchJson, now: t0 });
  assert.deepEqual(update, { version: '1.1.0', url: release.html_url, notes: 'novità' });
  await checkForUpdate({ currentVersion: '1.0.0', userData, fetchJson, now: t0 + 1000 });
  assert.equal(calls, 1, 'una richiesta al giorno');
  assert.equal(await checkForUpdate({ currentVersion: '1.1.0', userData, fetchJson, now: t0 + 2000 }), null, 'già aggiornata');
  await dismissUpdate(userData, '1.1.0');
  assert.equal(await checkForUpdate({ currentVersion: '1.0.0', userData, fetchJson, now: t0 + 3000 }), null, 'scartata');

  const other = await tempDir();
  const offline = async () => { throw new Error('offline'); };
  assert.equal(await checkForUpdate({ currentVersion: '1.0.0', userData: other, fetchJson: offline }), null);
  const evil = async () => ({ tag_name: 'v9.0.0', html_url: 'https://evil.example/x' });
  assert.equal((await checkForUpdate({ currentVersion: '1.0.0', userData: other, fetchJson: evil })).url, 'https://github.com/canardu1/open-scorm-studio/releases', 'solo link alle release del progetto');
});
