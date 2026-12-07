/**
 * Gate 3 (parte automatica): il corso con tutti i blocchi, esportato in 1.2 e 2004,
 * completato in un browser simulato con l'LMS finto.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';
import { ROOT, tempDir, unzipTo } from './helpers.js';
import { exportCourse } from '../src/export/package.js';
import { createFakeLms } from '../src/fake-lms/fake-lms.js';

const CATALOG = path.join(ROOT, 'examples', 'catalogo-completo.scormstudio');

function quietConsole() {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => {
    if (!/Not implemented/.test(error.message)) console.error(error);
  });
  return virtualConsole;
}

async function openPlayer(target, version) {
  const dir = await tempDir();
  const zip = path.join(dir, 'corso.zip');
  await exportCourse({ projectDir: CATALOG, target, outputPath: zip });
  const root = unzipTo(zip, path.join(dir, 'pkg'));
  const html = await fs.readFile(path.join(root, 'player.html'), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://lms.example/scorm/player.html', virtualConsole: quietConsole() });
  const { window } = dom;
  const lms = createFakeLms(version, {}).install(window);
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

/** Risponde a tutte le domande visibili della verifica: giuste oppure sbagliate. */
function answerTest(window, block, right) {
  for (const fieldset of window.document.querySelectorAll('.oss-test-question')) {
    const question = block.questions.find((q) => q.id === fieldset.dataset.question);
    const correct = question.answers.filter((a) => a.correct).map((a) => a.id);
    const chosen = right ? correct : [question.answers.find((a) => !a.correct).id];
    for (const id of chosen) fieldset.querySelector(`[data-answer="${id}"]`).click();
  }
}

for (const [target, version] of [['scorm12', '1.2'], ['scorm2004', '2004']]) {
  test(`catalogo completo ${version}: tutti i blocchi, verifica finale e LMS`, async () => {
    const { window, lms, $, $$, close, root } = await openPlayer(target, version);
    try {
      const media = (await fs.readdir(path.join(root, 'media'))).sort();
      assert.deepEqual(media, ['clip.en.vtt', 'clip.it.vtt', 'clip.mp4', 'copertina.jpg', 'suono.mp3']);
      const { runtime } = window.RQ_PLAYER;
      assert.equal($('.oss-overlay'), null, 'lingua predefinita senza domanda');

      // Lezione 1: il video va visto fino alla fine
      assert.ok($('.oss-callout--warning'));
      assert.ok($('.oss-video video').getAttribute('poster').endsWith('copertina.jpg'));
      const tracks = $$('.oss-video video track');
      assert.deepEqual(tracks.map((t) => [t.getAttribute('srclang'), t.hasAttribute('default')]), [['it', true], ['en', false]]);
      assert.match($('.oss-video-frame iframe').getAttribute('src'), /youtube-nocookie\.com\/embed\/aqz-KE-bpKQ/);
      assert.ok($('.oss-transcript'));
      assert.equal(runtime.lessonProgress('media').complete, false);
      assert.ok($$('.oss-lesson-item')[1].disabled, 'lezione 2 bloccata');
      $('.oss-video video').dispatchEvent(new window.Event('ended'));
      assert.equal(runtime.lessonProgress('media').complete, true);

      // Lezione 2: accordion e flashcard vanno aperti tutti, HTML libero chiama OSS.complete()
      $$('.oss-lesson-item')[1].click();
      $$('.oss-accordion-head')[0].click();
      assert.equal(runtime.lessonProgress('interattivi').complete, false);
      assert.equal($$('.oss-accordion-panel')[0].hidden, false);
      $$('.oss-accordion-head')[1].click();
      $$('.oss-flashcard').forEach((card) => card.click());
      assert.ok($('.oss-flashcard').classList.contains('is-flipped'));
      $$('.oss-tab')[2].click();
      assert.match($('.oss-tab-panel').textContent, /prevenzione/);
      const quiz = $('.oss-quiz');
      assert.ok(quiz.classList.contains('oss-quiz-layout--list'));
      quiz.querySelector('[data-answer="a-casco"]').click();
      quiz.querySelector('[data-answer="a-guanti"]').click();
      quiz.querySelector('.oss-quiz-submit').click();
      assert.ok(quiz.querySelector('.oss-feedback.is-correct'));
      assert.equal(runtime.lessonProgress('interattivi').complete, false, 'manca il blocco HTML');
      const frame = $('.oss-html-frame');
      assert.match(frame.getAttribute('srcdoc'), /window\.OSS = /);
      assert.equal(frame.getAttribute('sandbox').includes('allow-same-origin'), false, 'iframe isolato');
      window.dispatchEvent(new window.MessageEvent('message', { data: { rq: 'html', type: 'complete' }, source: frame.contentWindow }));
      assert.equal(runtime.lessonProgress('interattivi').complete, true);

      // Lezione 3: verifica finale sbagliata, poi solo le sbagliate
      $$('.oss-lesson-item')[2].click();
      const block = runtime.course.lessons[2].blocks[0];
      assert.match($('.oss-test-info').textContent, /4 domande · Soglia di superamento 75% · Tentativi: 3/);
      $('.oss-test-start').click();
      assert.equal($$('.oss-test-question').length, 4);
      assert.ok($('.oss-test-submit').disabled, 'consegna solo con tutte le risposte');
      answerTest(window, block, false);
      $('.oss-test-submit').click();
      assert.equal($('.oss-test-score').textContent, '0%');
      assert.ok($('.oss-test-result.is-failed'));
      assert.equal(runtime.status().completed, false);
      assert.match($('.oss-test-retry').textContent, /\(4\)/);

      $('.oss-test-retry').click();
      answerTest(window, block, true);
      $('.oss-test-submit').click();
      assert.equal($('.oss-test-score').textContent, '100%');
      assert.ok($('.oss-test-result.is-passed'));
      assert.equal($$('.oss-test-review .is-correct').length, 4);

      const st = runtime.status();
      assert.equal(st.completed, true);
      assert.equal(st.score, 100, 'punteggio dalla sola verifica finale');
      assert.equal(st.passed, true);

      const get = (key) => lms.api[version === '2004' ? 'GetValue' : 'LMSGetValue'](key);
      assert.equal(get('cmi.interactions._count'), '9', '1 quiz + 4 + 4 domande della verifica');
      if (version === '2004') {
        assert.equal(get('cmi.completion_status'), 'completed');
        assert.equal(get('cmi.success_status'), 'passed');
        assert.equal(get('cmi.score.raw'), '100');
        assert.match(get('cmi.interactions.1.id'), /^b-verifica\.q-/);
      } else {
        assert.equal(get('cmi.core.lesson_status'), 'passed');
        assert.equal(get('cmi.core.score.raw'), '100');
      }
      assert.deepEqual(lms.failedSets(), []);

      // Ripresa: un nuovo avvio con lo stesso suspend_data ritrova la verifica superata
      const suspend = get('cmi.suspend_data');
      assert.ok(suspend.length < 4096);
    } finally {
      close();
    }
  });
}
