import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLE } from './helpers.js';
import { loadProject } from '../src/core/project-fs.js';
import { validateProject } from '../src/core/format.js';
import { blockDefinitions } from '../src/blocks/definitions.js';
import { EditorStore } from '../src/editor/model/store.js';
import * as cmd from '../src/editor/model/commands.js';

async function store() {
  const { project } = await loadProject(EXAMPLE);
  let now = 0;
  const s = new EditorStore({ project, now: () => now });
  s.tick = (ms) => { now += ms; };
  return s;
}

const ids = (lesson) => lesson.blocks.map((b) => b.id);

test('comandi: non modificano il progetto originale e condividono le parti non toccate', async () => {
  const { project } = await loadProject(EXAMPLE);
  const snapshot = JSON.stringify(project);
  const next = cmd.setBlockValue(project, 'b-dpi-testo', ['html'], '<p>nuovo</p>', { lang: 'it' });
  assert.equal(JSON.stringify(project), snapshot);
  assert.equal(next.lessons[0], project.lessons[0], 'la lezione non toccata è lo stesso oggetto');
  assert.notEqual(next.lessons[1], project.lessons[1]);
  assert.equal(next.lessons[1].blocks[0].html.it, '<p>nuovo</p>');
  assert.equal(next.lessons[1].blocks[0].html.en, project.lessons[1].blocks[0].html.en);
});

test('comandi: aggiungi, sposta, duplica, copia ed elimina blocchi', async () => {
  const { project } = await loadProject(EXAMPLE);
  const added = cmd.addBlock(project, 'introduzione', 'quiz', { index: 1 });
  assert.equal(added.project.lessons[0].blocks[1].id, added.blockId);
  assert.equal(added.project.lessons[0].blocks[1].type, 'quiz');

  let p = cmd.moveBlock(project, 'b-dpi-vf', 'dpi', 0);
  assert.deepEqual(ids(p.lessons[1]), ['b-dpi-vf', 'b-dpi-testo', 'b-dpi-quiz']);
  p = cmd.moveBlock(p, 'b-dpi-vf', 'dpi', 3);
  assert.deepEqual(ids(p.lessons[1]), ['b-dpi-testo', 'b-dpi-quiz', 'b-dpi-vf'], 'spostare in fondo');
  p = cmd.moveBlock(p, 'b-dpi-quiz', 'introduzione', 1);
  assert.deepEqual(ids(p.lessons[0]), ['b-intro-testo', 'b-dpi-quiz', 'b-intro-img']);
  assert.deepEqual(ids(p.lessons[1]), ['b-dpi-testo', 'b-dpi-vf']);

  const dup = cmd.duplicateBlock(project, 'b-dpi-quiz');
  assert.deepEqual(ids(dup.project.lessons[1]).length, 4);
  assert.equal(dup.project.lessons[1].blocks[2].id, dup.blockId);
  assert.notEqual(dup.blockId, 'b-dpi-quiz');
  assert.deepEqual(dup.project.lessons[1].blocks[2].question, project.lessons[1].blocks[1].question);

  const copied = cmd.duplicateBlock(project, 'b-dpi-quiz', { toLessonId: 'introduzione' });
  assert.equal(copied.project.lessons[0].blocks.at(-1).id, copied.blockId);
  assert.deepEqual(validateProject(copied.project, blockDefinitions), [], 'id sempre unici');

  const removed = cmd.removeBlock(project, 'b-intro-img');
  assert.deepEqual(ids(removed.lessons[0]), ['b-intro-testo']);
});

test('comandi: lezioni e lingue', async () => {
  const { project } = await loadProject(EXAMPLE);
  const { project: p1, lessonId } = cmd.addLesson(project, { title: 'DPI e rischi specifici' });
  assert.equal(lessonId, 'dpi-e-rischi-specifici');
  const p2 = cmd.moveLesson(p1, lessonId, 0);
  assert.deepEqual(p2.lessons.map((l) => l.id), [lessonId, 'introduzione', 'dpi']);
  const p3 = cmd.setLessonField(p2, lessonId, 'title', 'Emergenze', 'it');
  assert.equal(p3.lessons[0].title.it, 'Emergenze');
  assert.equal(p3.lessons[0].id, lessonId, "l'id (e il nome del file) non segue il titolo");
  const p4 = cmd.addLanguage(p3, 'DE');
  assert.deepEqual(p4.course.languages, ['it', 'en', 'de']);
  assert.equal(cmd.removeLanguage(p4, 'it'), p4, 'la lingua predefinita non si rimuove');
  assert.deepEqual(cmd.removeLanguage(p4, 'de').course.languages, ['it', 'en']);
});

test('quiz: cambiare tipo mantiene il blocco valido', async () => {
  const { project } = await loadProject(EXAMPLE);
  let p = cmd.setBlockValue(project, 'b-dpi-quiz', ['variant'], 'truefalse');
  let quiz = cmd.findBlock(p, 'b-dpi-quiz').block;
  assert.deepEqual(quiz.answers.map((a) => a.id), ['true', 'false']);
  assert.equal(quiz.answers.filter((a) => a.correct).length, 1);

  p = cmd.setBlockValue(project, 'b-dpi-quiz', ['variant'], 'multiple');
  p = cmd.setBlockValue(p, 'b-dpi-quiz', ['answers', 2, 'correct'], true);
  assert.equal(cmd.findBlock(p, 'b-dpi-quiz').block.answers.filter((a) => a.correct).length, 2);
  p = cmd.setBlockValue(p, 'b-dpi-quiz', ['variant'], 'single');
  quiz = cmd.findBlock(p, 'b-dpi-quiz').block;
  assert.equal(quiz.answers.filter((a) => a.correct).length, 1, 'risposta singola: una sola corretta');
  assert.deepEqual(validateProject(p, blockDefinitions), []);

  p = cmd.addListItem(project, 'b-dpi-quiz', 'answers', { lang: 'it' });
  assert.equal(cmd.findBlock(p, 'b-dpi-quiz').block.answers.length, 5);
  p = cmd.removeListItem(p, 'b-dpi-quiz', 'answers', 0);
  assert.equal(cmd.findBlock(p, 'b-dpi-quiz').block.answers[0].id, 'a-colore');
});

test('annulla e ripristina, con la digitazione raggruppata', async () => {
  const s = await store();
  const original = s.project;
  for (const text of ['C', 'Ci', 'Cia', 'Ciao']) {
    s.apply((p) => cmd.setBlockValue(p, 'b-intro-testo', ['html'], text, { lang: 'it' }), { coalesce: 'b-intro-testo:html' });
    s.tick(200);
  }
  s.tick(5000);
  s.apply((p) => cmd.setBlockValue(p, 'b-intro-testo', ['html'], 'Ciao!', { lang: 'it' }), { coalesce: 'b-intro-testo:html' });
  assert.equal(s.past.length, 2, 'quattro battute ravvicinate = un passo, la quinta dopo una pausa = un altro');
  assert.ok(s.dirty);

  s.undo();
  assert.equal(cmd.findBlock(s.project, 'b-intro-testo').block.html.it, 'Ciao');
  s.undo();
  assert.equal(s.project, original);
  assert.equal(s.undo(), false);
  s.redo();
  s.redo();
  assert.equal(cmd.findBlock(s.project, 'b-intro-testo').block.html.it, 'Ciao!');
  assert.equal(s.redo(), false);
});

test('annulla ripristina anche la selezione; una nuova modifica cancella il ripristina', async () => {
  const s = await store();
  s.select({ lessonId: 'dpi', blockId: 'b-dpi-quiz' });
  const { blockId } = s.apply((p) => {
    const r = cmd.addBlock(p, 'introduzione', 'text');
    return { project: r.project, blockId: r.blockId, select: { lessonId: 'introduzione', blockId: r.blockId } };
  });
  assert.deepEqual(s.state.selection, { lessonId: 'introduzione', blockId });
  s.undo();
  assert.deepEqual(s.state.selection, { lessonId: 'dpi', blockId: 'b-dpi-quiz' });
  s.apply((p) => cmd.removeBlock(p, 'b-dpi-vf'));
  assert.equal(s.canRedo, false);
  assert.deepEqual(s.state.selection, { lessonId: 'dpi', blockId: 'b-dpi-quiz' });
  s.apply((p) => cmd.removeBlock(p, 'b-dpi-quiz'));
  assert.equal(s.state.selection.blockId, null, 'la selezione di un blocco eliminato si azzera');
});

test('salvataggio: versione salvata e modifiche successive', async () => {
  const s = await store();
  assert.equal(s.dirty, false);
  s.apply((p) => cmd.setLessonField(p, 'dpi', 'minTimeSeconds', 120));
  const saving = s.version;
  s.apply((p) => cmd.setLessonField(p, 'dpi', 'minTimeSeconds', 180));
  s.markSaved(saving);
  assert.equal(s.dirty, true, 'una modifica arrivata durante il salvataggio resta da salvare');
  s.markSaved(s.version);
  assert.equal(s.dirty, false);
});
