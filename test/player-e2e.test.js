/**
 * Test end-to-end: esporta il corso di esempio, apre il player in un browser
 * simulato (jsdom) collegato all'LMS finto e lo usa come farebbe un utente.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';
import { EXAMPLE, tempDir, unzipTo } from './helpers.js';
import { exportCourse } from '../src/export/package.js';
import { createFakeLms } from '../src/fake-lms/fake-lms.js';

/** Console di jsdom: mostra gli errori veri, ignora le funzioni del browser che jsdom non implementa (scrollTo). */
function quietConsole() {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => {
    if (!/Not implemented/.test(error.message)) console.error(error);
  });
  virtualConsole.on('error', (...args) => console.error(...args));
  return virtualConsole;
}

async function openPlayer(target, version, lmsData) {
  const dir = await tempDir();
  const zip = path.join(dir, 'corso.zip');
  await exportCourse({ projectDir: EXAMPLE, target, outputPath: zip });
  const root = unzipTo(zip, path.join(dir, 'pkg'));
  const html = await fs.readFile(path.join(root, 'player.html'), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://lms.example/scorm/player.html', virtualConsole: quietConsole() });
  const { window } = dom;
  const lms = createFakeLms(version, { data: lmsData }).install(window);
  window.eval(await fs.readFile(path.join(root, 'course-data.js'), 'utf8'));
  window.eval(await fs.readFile(path.join(root, 'player.js'), 'utf8'));
  const $ = (selector) => window.document.querySelector(selector);
  const $$ = (selector) => [...window.document.querySelectorAll(selector)];
  const close = () => {
    window.RQ_PLAYER?.player.destroy();
    window.close();
  };
  return { window, lms, $, $$, close, root };
}

for (const [target, version] of [['scorm12', '1.2'], ['scorm2004', '2004']]) {
  test(`player ${version}: un utente completa il corso`, async () => {
    const { window, lms, $, $$, close } = await openPlayer(target, version);
    try {
      // Scelta della lingua
      assert.ok($('.oss-overlay'), 'selettore della lingua visibile');
      $('.oss-overlay [data-lang="en"]').click();
      assert.equal($('.oss-overlay'), null);
      assert.equal($('.oss-lesson-heading').textContent, 'Introduction and regulations');
      assert.equal(window.document.documentElement.lang, 'en');

      // Lezione 1: senza IntersectionObserver i blocchi contano come visti appena disegnati
      const items = $$('.oss-lesson-item');
      assert.equal(items.length, 2);
      assert.ok(items[0].classList.contains('is-done'));
      assert.equal(items[1].disabled, false, 'lezione 2 sbloccata dopo la 1');
      assert.equal($('.oss-image img').getAttribute('src'), 'media/cartello.svg');

      // Lezione 2
      items[1].click();
      assert.equal($('.oss-lesson-heading').textContent, 'PPE and specific risks');
      assert.match($('.oss-time').textContent, /Minimum time/);

      const [quiz, tf] = $$('.oss-quiz');
      quiz.querySelector('[data-answer="a-ce"]').click();
      quiz.querySelector('.oss-quiz-submit').click();
      assert.ok(quiz.querySelector('.oss-feedback.is-correct'));
      assert.ok(quiz.querySelector('[data-answer="a-ce"]').classList.contains('is-correct'));

      tf.querySelector('[data-answer="true"]').click();
      tf.querySelector('.oss-quiz-submit').click();

      const { runtime } = window.RQ_PLAYER;
      assert.equal(runtime.lessonProgress('dpi').complete, false, 'manca ancora il tempo minimo');
      runtime.addTime({ open: 61, active: 61 });
      assert.match($('.oss-time').textContent, /reached/);
      assert.match($('.oss-summary').textContent, /Course completed/);

      // Chiusura della pagina
      window.dispatchEvent(new window.Event('pagehide'));
      assert.equal(lms.state, 'terminated');
      if (version === '2004') {
        assert.equal(lms.data['cmi.completion_status'], 'completed');
        assert.equal(lms.data['cmi.success_status'], 'passed');
        assert.equal(lms.data['cmi.score.raw'], '100');
        assert.equal(lms.data['cmi.exit'], 'normal');
      } else {
        assert.equal(lms.data['cmi.core.lesson_status'], 'passed');
        assert.equal(lms.data['cmi.core.score.raw'], '100');
      }
      assert.equal(lms.data['cmi.interactions.0.id'], 'b-dpi-quiz');
      assert.deepEqual(lms.failedSets(), [], 'nessun valore rifiutato dall\'LMS');
    } finally {
      close();
    }
  });
}

test('player: riprende dove l\'utente aveva lasciato', async () => {
  const first = await openPlayer('scorm2004', '2004');
  first.$('.oss-overlay [data-lang="it"]').click();
  first.$$('.oss-lesson-item')[1].click();
  first.window.dispatchEvent(new first.window.Event('pagehide'));
  const resume = first.lms.resumeData();
  first.close();

  const second = await openPlayer('scorm2004', '2004', resume);
  try {
    assert.equal(second.$('.oss-overlay'), null, 'la lingua scelta è nello stato salvato');
    assert.equal(second.$('.oss-lesson-heading').textContent, 'DPI e rischi specifici');
    assert.ok(second.$$('.oss-lesson-item')[0].classList.contains('is-done'));
  } finally {
    second.close();
  }
});

test('player senza LMS: avviso e corso navigabile', async () => {
  const dir = await tempDir();
  const zip = path.join(dir, 'corso.zip');
  await exportCourse({ projectDir: EXAMPLE, target: 'html', outputPath: zip });
  const root = unzipTo(zip, path.join(dir, 'pkg'));
  const dom = new JSDOM(await fs.readFile(path.join(root, 'player.html'), 'utf8'), { runScripts: 'outside-only', virtualConsole: quietConsole() });
  const { window } = dom;
  window.eval(await fs.readFile(path.join(root, 'course-data.js'), 'utf8'));
  window.eval(await fs.readFile(path.join(root, 'player.js'), 'utf8'));
  try {
    assert.match(window.document.querySelector('.oss-banner').textContent, /Nessun LMS|No LMS/);
    assert.ok(window.document.querySelector('.oss-lesson-heading'));
  } finally {
    window.RQ_PLAYER.player.destroy();
    window.close();
  }
});
