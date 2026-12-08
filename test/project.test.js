import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { EXAMPLE, copyExample, tempDir } from './helpers.js';
import { loadProject, createProject, ProjectStore } from '../src/core/project-fs.js';
import { validateProject, newLesson, newBlock, slugify, uniqueLessonId, SCHEMA_VERSION } from '../src/core/format.js';
import { blockDefinitions, createRegistry } from '../src/blocks/definitions.js';
import { translatableTexts, mediaPaths, validateBlock } from '../src/blocks/schema.js';
import { missingLanguages, matchLanguage, t } from '../src/shared/i18n.js';

test('il corso di esempio si carica ed è valido', async () => {
  const { project } = await loadProject(EXAMPLE);
  assert.deepEqual(project.lessons.map((l) => l.id), ['introduzione', 'dpi']);
  assert.equal(project.course.lessons, undefined, "l'ordine delle lezioni vive solo nel file");
  assert.deepEqual(validateProject(project, blockDefinitions), []);
});

test('nuovo progetto: cartelle e file previsti', async () => {
  const dir = path.join(await tempDir(), 'nuovo.scormstudio');
  const { project } = await createProject(dir, { title: 'Corso antincendio', language: 'it' });
  const entries = (await fs.readdir(dir)).sort();
  assert.deepEqual(entries, ['course.json', 'lessons', 'media', 'theme']);
  assert.deepEqual(await fs.readdir(path.join(dir, 'lessons')), ['introduzione.json']);
  const course = JSON.parse(await fs.readFile(path.join(dir, 'course.json'), 'utf8'));
  assert.equal(course.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(course.lessons, ['introduzione']);
  assert.equal(project.course.title.it, 'Corso antincendio');
  await assert.rejects(createProject(dir), /non è vuota/);
});

test('salvataggio incrementale: scrive solo i file cambiati', async () => {
  const dir = await copyExample();
  const { store, project } = await loadProject(dir);

  assert.deepEqual(await store.save(project), { written: [], removed: [] }, 'senza modifiche non scrive nulla');

  project.lessons[1].blocks[0].html.it = '<h2>Modificato</h2>';
  assert.deepEqual(await store.save(project), { written: ['lessons/dpi.json'], removed: [] });

  project.lessons.reverse();
  assert.deepEqual(await store.save(project), { written: ['course.json'], removed: [] }, 'riordinare tocca solo course.json');

  const lesson = newLesson({ title: 'Emergenze e primo soccorso', existingIds: project.lessons.map((l) => l.id) });
  project.lessons.push(lesson);
  const added = await store.save(project);
  assert.deepEqual(added.written.sort(), ['course.json', 'lessons/emergenze-e-primo-soccorso.json']);

  project.lessons = project.lessons.filter((l) => l.id !== 'introduzione');
  const removed = await store.save(project);
  assert.deepEqual(removed, { written: ['course.json'], removed: ['lessons/introduzione.json'] });
  await assert.rejects(fs.access(path.join(dir, 'lessons/introduzione.json')));

  const reloaded = await new ProjectStore(dir).load();
  assert.deepEqual(reloaded.lessons.map((l) => l.id), ['dpi', 'emergenze-e-primo-soccorso']);
  assert.equal(reloaded.lessons[0].blocks[0].html.it, '<h2>Modificato</h2>');
  const leftovers = (await fs.readdir(path.join(dir, 'lessons'))).filter((f) => f.endsWith('.tmp'));
  assert.deepEqual(leftovers, [], 'nessun file temporaneo rimasto');
});

test('schemaVersion: rifiuta file più recenti o senza versione', async () => {
  const dir = await copyExample();
  const coursePath = path.join(dir, 'course.json');
  const course = JSON.parse(await fs.readFile(coursePath, 'utf8'));
  await fs.writeFile(coursePath, JSON.stringify({ ...course, schemaVersion: SCHEMA_VERSION + 1 }));
  await assert.rejects(loadProject(dir), /versione più recente/);
  const { schemaVersion, ...noVersion } = course;
  await fs.writeFile(coursePath, JSON.stringify(noVersion));
  await assert.rejects(loadProject(dir), /schemaVersion mancante/);
});

test('errori leggibili: JSON rotto, lezione mancante, id incoerente', async () => {
  const dir = await copyExample();
  await fs.writeFile(path.join(dir, 'lessons/dpi.json'), '{ rotto');
  await assert.rejects(loadProject(dir), /lessons\/dpi.json: JSON non valido/);
  await fs.rm(path.join(dir, 'lessons/dpi.json'));
  await assert.rejects(loadProject(dir), /lessons\/dpi.json: file non trovato/);
  const intro = JSON.parse(await fs.readFile(path.join(dir, 'lessons/introduzione.json'), 'utf8'));
  await fs.writeFile(path.join(dir, 'lessons/dpi.json'), JSON.stringify({ ...intro, id: 'altro' }));
  await assert.rejects(loadProject(dir), /non corrisponde al nome del file/);
});

test('validazione: trova gli errori tipici', async () => {
  const { project } = await loadProject(EXAMPLE);
  const quiz = project.lessons[1].blocks[1];
  quiz.answers.forEach((a) => { a.correct = false; });
  project.lessons[1].blocks.push({ ...project.lessons[1].blocks[0] });
  project.lessons[0].blocks[1].src = { en: 'media/cartello.svg' };
  project.course.scorm.completion = 'final-test';
  const errors = validateProject(project, blockDefinitions).join('\n');
  assert.match(errors, /segna almeno una risposta corretta/);
  assert.match(errors, /id duplicato "b-dpi-testo"/);
  assert.match(errors, /manca l'immagine nella lingua predefinita/);
  assert.match(errors, /non ne contiene una/);
});

test('blocchi: valori predefiniti, testi traducibili e media', () => {
  const quiz = newBlock(blockDefinitions, 'quiz', { language: 'it' });
  assert.equal(quiz.type, 'quiz');
  assert.equal(quiz.answers.length, 2);
  assert.deepEqual(quiz.question, { it: '' });
  assert.ok(quiz.answers[0].id && quiz.answers[0].id !== quiz.answers[1].id);
  const texts = translatableTexts(blockDefinitions.get('quiz'), quiz).map((x) => x.path.join('.'));
  assert.deepEqual(texts, ['question', 'answers.0.text', 'answers.1.text', 'feedbackCorrect', 'feedbackWrong']);

  const image = newBlock(blockDefinitions, 'image');
  image.src = { it: 'media/a.png', en: 'media/b.png' };
  assert.deepEqual(mediaPaths(blockDefinitions.get('image'), image), ['media/a.png', 'media/b.png']);
  assert.deepEqual(validateBlock(blockDefinitions.get('image'), image, { languages: ['it'], defaultLanguage: 'it' }), []);
  assert.throws(() => newBlock(blockDefinitions, 'sconosciuto'), /sconosciuto/);
});

test('registro: rifiuta moduli incompleti o duplicati', () => {
  const ok = { type: 'x', label: 'X', props: {}, isComplete: () => true };
  assert.throws(() => createRegistry([{ type: 'y', label: 'Y', props: {} }]), /manca "isComplete"/);
  assert.throws(() => createRegistry([{ ...ok, scored: true }]), /score\(\)/);
  assert.throws(() => createRegistry([ok, ok]), /due volte/);
});

test('lingue e id', () => {
  assert.equal(slugify('DPI e rischi specifici!'), 'dpi-e-rischi-specifici');
  assert.equal(slugify('Perché è così'), 'perche-e-cosi');
  assert.equal(uniqueLessonId('Intro', ['intro', 'intro-2']), 'intro-3');
  assert.equal(matchLanguage('en-US', ['it', 'en']), 'en');
  assert.equal(matchLanguage('de', ['it', 'en']), null);
  assert.equal(t({ it: 'ciao', en: '' }, 'en', 'it'), 'ciao');
  assert.deepEqual(missingLanguages({ it: 'x', en: ' ' }, ['it', 'en', 'de']), ['en', 'de']);
});

test('migrazione 1 → 2: il quiz riceve il layout predefinito', async () => {
  const dir = await copyExample();
  const lessonPath = path.join(dir, 'lessons', 'dpi.json');
  const v1 = JSON.parse(await fs.readFile(lessonPath, 'utf8'));
  v1.schemaVersion = 1;
  for (const block of v1.blocks) delete block.layout;
  v1.blocks.find((b) => b.type === 'text').layout = 'wide';
  await fs.writeFile(lessonPath, JSON.stringify(v1, null, 2));
  const coursePath = path.join(dir, 'course.json');
  const course = JSON.parse(await fs.readFile(coursePath, 'utf8'));
  await fs.writeFile(coursePath, JSON.stringify({ ...course, schemaVersion: 1 }, null, 2));

  const { project } = await loadProject(dir);
  const dpi = project.lessons.find((l) => l.id === 'dpi');
  assert.equal(dpi.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(dpi.blocks.filter((b) => b.type === 'quiz').map((b) => b.layout), ['grid', 'grid']);
  assert.equal(dpi.blocks.find((b) => b.type === 'text').layout, 'wide', 'gli altri blocchi restano come sono');
  assert.deepEqual(validateProject(project, blockDefinitions), []);
});

test('migrazione 2 → 3: il video riceve i sottotitoli vuoti', async () => {
  const dir = path.join(await tempDir(), 'catalogo.scormstudio');
  await fs.cp(path.join(path.dirname(EXAMPLE), 'catalogo-completo.scormstudio'), dir, { recursive: true });
  const lessonPath = path.join(dir, 'lessons', 'media.json');
  const v2 = JSON.parse(await fs.readFile(lessonPath, 'utf8'));
  v2.schemaVersion = 2;
  for (const block of v2.blocks) delete block.captions;
  await fs.writeFile(lessonPath, JSON.stringify(v2, null, 2));
  const { project } = await loadProject(dir);
  const videos = project.lessons[0].blocks.filter((b) => b.type === 'video');
  assert.equal(videos.length, 2);
  assert.ok(videos.every((v) => JSON.stringify(v.captions) === '{}'));
  assert.deepEqual(validateProject(project, blockDefinitions), []);
});

test('migrazione 3 → 4: lo sblocco della lezione successiva diventa «per andare avanti» su questa', async () => {
  const dir = path.join(await tempDir(), 'catalogo.scormstudio');
  await fs.cp(path.join(path.dirname(EXAMPLE), 'catalogo-completo.scormstudio'), dir, { recursive: true });
  const coursePath = path.join(dir, 'course.json');
  const course = JSON.parse(await fs.readFile(coursePath, 'utf8'));
  await fs.writeFile(coursePath, JSON.stringify({ ...course, schemaVersion: 3 }, null, 2));
  // Schema 3: «unlock» sulla lezione che si apre. Anche sulla prima, dove non aveva effetto.
  const unlocks = { media: 'after-previous', interattivi: 'free', verifica: 'after-previous' };
  for (const [id, unlock] of Object.entries(unlocks)) {
    const file = path.join(dir, 'lessons', id + '.json');
    const { advance, blocks, ...lesson } = JSON.parse(await fs.readFile(file, 'utf8'));
    await fs.writeFile(file, JSON.stringify({ ...lesson, schemaVersion: 3, unlock, blocks }, null, 2));
  }
  const { store, project } = await loadProject(dir);
  assert.deepEqual(project.lessons.map((l) => [l.id, l.advance]), [['media', 'free'], ['interattivi', 'after-complete'], ['verifica', 'free']]);
  assert.ok(project.lessons.every((l) => !('unlock' in l)));
  assert.deepEqual(validateProject(project, blockDefinitions), []);
  await store.save(project);
  const saved = JSON.parse(await fs.readFile(path.join(dir, 'lessons', 'interattivi.json'), 'utf8'));
  assert.equal(saved.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(Object.keys(saved).slice(0, 6), ['schemaVersion', 'id', 'title', 'minTimeSeconds', 'advance', 'blocks'], '«advance» prende il posto di «unlock»');
});
