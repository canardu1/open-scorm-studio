import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLE } from './helpers.js';
import { loadProject } from '../src/core/project-fs.js';
import { courseData } from '../src/export/package.js';
import { blockDefinitions } from '../src/blocks/definitions.js';
import { CourseRuntime } from '../src/player/runtime.js';
import { createScormClient } from '../src/player/scorm-client.js';
import { createFakeLms } from '../src/fake-lms/fake-lms.js';

const { project } = await loadProject(EXAMPLE);

function setup(version, { data, rules } = {}) {
  const course = courseData(project, version);
  Object.assign(course.scorm, rules);
  const lms = createFakeLms(version, { data });
  const scorm = createScormClient({ version, api: lms.api, now: () => new Date(2026, 11, 7, 10, 30, 0) });
  const runtime = new CourseRuntime({ course, registry: blockDefinitions, scorm }).start();
  return { lms, runtime, scorm };
}

/** Completa il corso: vede tutti i blocchi, risponde ai quiz, passa il tempo minimo. */
function playThrough(runtime, { quizCorrect = true, tfCorrect = true } = {}) {
  runtime.markViewed('b-intro-testo');
  runtime.markViewed('b-intro-img');
  assert.ok(runtime.setCurrentLesson('dpi'));
  runtime.markViewed('b-dpi-testo');
  runtime.markViewed('b-dpi-quiz');
  runtime.markViewed('b-dpi-vf');
  runtime.updateBlock('b-dpi-quiz', { selected: [quizCorrect ? 'a-ce' : 'a-colore'], attempts: 1, correct: quizCorrect });
  runtime.updateBlock('b-dpi-vf', { selected: [tfCorrect ? 'true' : 'false'], attempts: 1, correct: tfCorrect });
  runtime.addTime({ open: 70, active: 65 });
}

for (const version of ['1.2', '2004']) {
  const statusKey = version === '2004' ? 'cmi.completion_status' : 'cmi.core.lesson_status';

  test(`SCORM ${version}: avvio, stato iniziale e lingua`, () => {
    const { lms, runtime } = setup(version);
    assert.equal(lms.state, 'running');
    assert.equal(lms.data[statusKey], 'incomplete');
    assert.equal(runtime.language, 'it');
    assert.ok(runtime.needsLanguageChoice, 'due lingue e nessuna preferenza: chiede la lingua');

    const langKey = version === '2004' ? 'cmi.learner_preference.language' : 'cmi.student_preference.language';
    const english = setup(version, { data: { [langKey]: 'en-GB' } });
    assert.equal(english.runtime.language, 'en');
    assert.equal(english.runtime.needsLanguageChoice, false);
  });

  test(`SCORM ${version}: sblocco, tempo minimo e completamento`, () => {
    const { lms, runtime } = setup(version);
    assert.ok(runtime.isLocked('dpi'), 'la lezione 2 si sblocca dopo la 1');
    assert.equal(runtime.setCurrentLesson('dpi'), false);
    runtime.markViewed('b-intro-testo');
    runtime.markViewed('b-intro-img');
    assert.ok(runtime.lessonProgress('introduzione').complete);
    assert.equal(runtime.isLocked('dpi'), false);

    runtime.setCurrentLesson('dpi');
    for (const id of ['b-dpi-testo', 'b-dpi-quiz', 'b-dpi-vf']) runtime.markViewed(id);
    runtime.updateBlock('b-dpi-quiz', { selected: ['a-ce'], attempts: 1, correct: true });
    runtime.updateBlock('b-dpi-vf', { selected: ['true'], attempts: 1, correct: true });
    assert.equal(runtime.lessonProgress('dpi').complete, false, 'manca il tempo minimo');
    runtime.addTime({ open: 30, active: 30 });
    assert.equal(runtime.lessonProgress('dpi').remainingSeconds, 30);
    runtime.addTime({ open: 40, active: 30 });
    assert.ok(runtime.lessonProgress('dpi').complete);
    const st = runtime.status();
    assert.ok(st.completed);
    assert.equal(st.score, 100);
    assert.equal(st.passed, true);
    if (version === '2004') {
      assert.equal(lms.data['cmi.completion_status'], 'completed');
      assert.equal(lms.data['cmi.success_status'], 'passed');
      assert.equal(lms.data['cmi.score.raw'], '100');
      assert.equal(lms.data['cmi.score.scaled'], '1');
    } else {
      assert.equal(lms.data['cmi.core.lesson_status'], 'passed');
      assert.equal(lms.data['cmi.core.score.raw'], '100');
    }
    assert.deepEqual(lms.failedSets(), [], 'nessun valore rifiutato dall\'LMS');
  });

  test(`SCORM ${version}: interactions nel formato giusto`, () => {
    const { lms, runtime } = setup(version);
    playThrough(runtime, { quizCorrect: true, tfCorrect: false });
    const d = lms.data;
    assert.equal(d['cmi.interactions.0.id'], 'b-dpi-quiz');
    assert.equal(d['cmi.interactions.0.type'], 'choice');
    assert.equal(d['cmi.interactions.0.result'], 'correct');
    assert.equal(d['cmi.interactions.1.type'], 'true-false');
    if (version === '2004') {
      assert.equal(d['cmi.interactions.0.learner_response'], 'a-ce');
      assert.equal(d['cmi.interactions.0.correct_responses.0.pattern'], 'a-ce');
      assert.equal(d['cmi.interactions.0.timestamp'], '2026-12-07T10:30:00');
      assert.equal(d['cmi.interactions.1.learner_response'], 'false');
      assert.equal(d['cmi.interactions.1.result'], 'incorrect');
    } else {
      assert.equal(d['cmi.interactions.0.student_response'], 'a');
      assert.equal(d['cmi.interactions.0.time'], '10:30:00');
      assert.equal(d['cmi.interactions.1.student_response'], 'f');
      assert.equal(d['cmi.interactions.1.correct_responses.0.pattern'], 't');
      assert.equal(d['cmi.interactions.1.result'], 'wrong');
    }
    assert.deepEqual(lms.failedSets(), []);
  });

  test(`SCORM ${version}: sotto soglia, failed oppure incomplete`, () => {
    const failed = setup(version);
    playThrough(failed.runtime, { quizCorrect: true, tfCorrect: false });
    assert.equal(failed.runtime.status().score, 50);
    if (version === '2004') {
      assert.equal(failed.lms.data['cmi.completion_status'], 'completed');
      assert.equal(failed.lms.data['cmi.success_status'], 'failed');
    } else {
      assert.equal(failed.lms.data['cmi.core.lesson_status'], 'failed');
    }

    const soft = setup(version, { rules: { onFail: 'incomplete' } });
    playThrough(soft.runtime, { quizCorrect: true, tfCorrect: false });
    if (version === '2004') assert.equal(soft.lms.data['cmi.success_status'], 'unknown');
    else assert.equal(soft.lms.data['cmi.core.lesson_status'], 'incomplete');

    const low = setup(version, { rules: { passThreshold: 50 } });
    playThrough(low.runtime, { quizCorrect: true, tfCorrect: false });
    assert.equal(low.runtime.status().passed, true, 'soglia configurabile');
  });

  test(`SCORM ${version}: ripresa dallo stato salvato`, () => {
    const first = setup(version);
    first.runtime.setLanguage('en');
    first.runtime.markViewed('b-intro-testo');
    first.runtime.markViewed('b-intro-img');
    first.runtime.setCurrentLesson('dpi');
    first.runtime.updateBlock('b-dpi-quiz', { selected: ['a-ce'], attempts: 1, correct: true });
    first.runtime.addTime({ open: 20, active: 15 });
    first.runtime.finish();
    assert.equal(first.lms.state, 'terminated');
    assert.equal(first.lms.data[version === '2004' ? 'cmi.exit' : 'cmi.core.exit'], 'suspend');
    const sessionKey = version === '2004' ? 'cmi.session_time' : 'cmi.core.session_time';
    assert.equal(first.lms.data[sessionKey], version === '2004' ? 'PT0H0M15S' : '0000:00:15');

    const second = setup(version, { data: first.lms.resumeData() });
    const r = second.runtime;
    assert.equal(r.language, 'en');
    assert.equal(r.needsLanguageChoice, false);
    assert.equal(r.state.current, 'dpi');
    assert.ok(r.lessonProgress('introduzione').complete);
    assert.equal(r.lessonProgress('dpi').activeSeconds, 15);
    assert.equal(r.blockState('b-dpi-quiz').correct, true);
  });
}

test('SCORM 1.2: lo stato resta sotto i 4.096 caratteri anche con un corso grande', () => {
  const big = JSON.parse(JSON.stringify(project));
  const template = big.lessons[0].blocks[0];
  for (let l = 0; l < 30; l += 1) {
    const lesson = { ...big.lessons[0], id: 'lezione-' + l, advance: 'free', blocks: [] };
    for (let b = 0; b < 25; b += 1) lesson.blocks.push({ ...template, id: `b-${l}-${b}-${Math.random().toString(36).slice(2, 9)}` });
    big.lessons.push(lesson);
  }
  const course = courseData(big, '1.2');
  const lms = createFakeLms('1.2');
  const scorm = createScormClient({ version: '1.2', api: lms.api });
  const runtime = new CourseRuntime({ course, registry: blockDefinitions, scorm }).start();
  for (const lesson of course.lessons) for (const block of lesson.blocks) runtime.markViewed(block.id);
  runtime.commit();
  assert.ok(lms.data['cmi.suspend_data'].length <= 4096, `lunghezza ${lms.data['cmi.suspend_data'].length}`);
  assert.deepEqual(lms.failedSets(), []);
});

test('senza LMS il player funziona comunque', () => {
  const course = courseData(project, '2004');
  const scorm = createScormClient({ version: '2004', api: null });
  const runtime = new CourseRuntime({ course, registry: blockDefinitions, scorm }).start();
  runtime.markViewed('b-intro-testo');
  runtime.markViewed('b-intro-img');
  assert.ok(runtime.lessonProgress('introduzione').complete);
  assert.equal(runtime.commit(), false);
  runtime.finish();
});

test('«dopo aver completato questa lezione» blocca tutte le lezioni successive, non solo la prossima', () => {
  const three = JSON.parse(JSON.stringify(project));
  three.lessons.push({ ...three.lessons[1], id: 'terza', advance: 'free', blocks: [] });
  three.lessons[1].advance = 'free';
  const course = courseData(three, '2004');
  const lms = createFakeLms('2004');
  const runtime = new CourseRuntime({ course, registry: blockDefinitions, scorm: createScormClient({ version: '2004', api: lms.api }) }).start();
  assert.ok(runtime.isLocked('dpi'));
  assert.ok(runtime.isLocked('terza'), 'non si salta la lezione da completare passando dal menu');
  runtime.markViewed('b-intro-testo');
  runtime.markViewed('b-intro-img');
  assert.equal(runtime.isLocked('dpi'), false);
  assert.equal(runtime.isLocked('terza'), false, 'la lezione 2 è «subito»');
  const preview = courseData(three, '2004', { preview: true });
  assert.equal(preview.lessons[0].advance, 'after-complete', 'l\'anteprima mostra le regole vere');
  const fresh = new CourseRuntime({ course: preview, registry: blockDefinitions, scorm: createScormClient({ version: '2004', api: createFakeLms('2004').api }) }).start();
  assert.equal(fresh.setCurrentLesson('terza'), false);
  assert.equal(fresh.setCurrentLesson('terza', { force: true }), true, 'l\'editor apre la lezione selezionata');
});
