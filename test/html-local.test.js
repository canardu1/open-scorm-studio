/** Export HTML: i progressi restano nel browser (localStorage) e si ritrovano riaprendo il corso. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';
import { EXAMPLE, tempDir, unzipTo } from './helpers.js';
import { exportCourse } from '../src/export/package.js';

const quiet = () => {
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { if (!/Not implemented/.test(e.message)) console.error(e); });
  return vc;
};

async function open(root, saved) {
  const html = await fs.readFile(path.join(root, 'player.html'), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://corsi.example/sicurezza/player.html', virtualConsole: quiet() });
  const { window } = dom;
  for (const [k, v] of Object.entries(saved)) window.localStorage.setItem(k, v);
  window.eval(await fs.readFile(path.join(root, 'course-data.js'), 'utf8'));
  window.eval(await fs.readFile(path.join(root, 'player.js'), 'utf8'));
  return window;
}

test('export HTML: progressi salvati nel browser e ripresi', async () => {
  const dir = await tempDir();
  const zip = path.join(dir, 'html.zip');
  await exportCourse({ projectDir: EXAMPLE, target: 'html', outputPath: zip });
  const root = unzipTo(zip, path.join(dir, 'pkg'));

  const first = await open(root, {});
  const { runtime } = first.RQ_PLAYER;
  assert.ok(first.RQ_PLAYER.scorm.initialized, 'il salvataggio locale fa da LMS');
  assert.match(first.document.querySelector('.oss-banner--local').textContent, /salvati in questo browser/);
  assert.equal(first.document.querySelector('.oss-banner:not(.oss-banner--local)'), null, 'niente avviso «nessun LMS»');
  const firstLesson = runtime.course.lessons[0];
  for (const block of firstLesson.blocks) runtime.markViewed(block.id);
  runtime.commit('test');
  first.dispatchEvent(new first.Event('pagehide'));
  const saved = {};
  for (let i = 0; i < first.localStorage.length; i++) {
    const k = first.localStorage.key(i);
    saved[k] = first.localStorage.getItem(k);
  }
  const key = 'oss-course:' + runtime.course.id;
  assert.ok(saved[key], 'stato nel localStorage');
  const stored = JSON.parse(saved[key]);
  assert.ok(stored['cmi.suspend_data']);
  assert.equal(Object.keys(stored).some((k) => k.startsWith('cmi.interactions')), false);
  first.close();

  const second = await open(root, saved);
  const again = second.RQ_PLAYER.runtime;
  assert.ok(firstLesson.blocks.every((b) => again.blockState(b.id).viewed), 'i blocchi visti restano visti');
  second.close();
});
