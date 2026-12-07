import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLE } from './helpers.js';
import { loadProject } from '../src/core/project-fs.js';
import { blockDefinitions } from '../src/blocks/definitions.js';
import { translationEntries, missingEntries, missingByOwner, translationsToCsv, translationsFromCsv } from '../src/core/translations.js';
import { parseCsv } from '../src/core/questions-csv.js';
import * as cmd from '../src/editor/model/commands.js';

const { project } = await loadProject(EXAMPLE);

test('traduzioni: chiavi stabili fatte di id', () => {
  const keys = translationEntries(project, blockDefinitions).map((e) => e.key);
  assert.ok(keys.includes('course.title'));
  assert.ok(keys.includes('lesson.dpi.title'));
  assert.ok(keys.includes('block.b-dpi-quiz.question'));
  assert.ok(keys.includes('block.b-dpi-quiz.answers.a-colore.text'));
  assert.ok(!keys.some((k) => k.endsWith('.src')), 'i file media non sono testi da tradurre');
  assert.equal(new Set(keys).size, keys.length);
});

test('traduzioni: testi mancanti per lingua, blocco e lezione', () => {
  assert.deepEqual(missingEntries(project, blockDefinitions, 'en').map((e) => e.key), []);
  const p = cmd.setTranslation(project, ['block', 'b-dpi-quiz', 'answers', 1, 'text'], 'en', '');
  const p2 = cmd.setTranslation(p, ['lesson', 'dpi', 'title'], 'en', '');
  assert.deepEqual(missingEntries(p2, blockDefinitions, 'en').map((e) => e.key), ['lesson.dpi.title', 'block.b-dpi-quiz.answers.a-colore.text']);
  assert.deepEqual(missingByOwner(p2, blockDefinitions, 'en'), { blocks: { 'b-dpi-quiz': 1 }, lessons: { dpi: 2 } });
  assert.equal(missingEntries(p2, blockDefinitions, 'it').length, 0, 'la lingua predefinita non ha mancanti');
  // Una lingua nuova: tutto da tradurre
  const p3 = cmd.addLanguage(project, 'de');
  assert.equal(missingEntries(p3, blockDefinitions, 'de').length, translationEntries(p3, blockDefinitions).filter((e) => e.value.it && e.value.it.trim()).length);
});

test('CSV per i traduttori: andata e ritorno, annullabile in un passo', () => {
  const withDe = cmd.addLanguage(project, 'de');
  const csv = translationsToCsv(withDe, blockDefinitions);
  assert.equal(csv.charCodeAt(0), 0xfeff, 'BOM per Excel');
  const rows = parseCsv(csv);
  assert.deepEqual(rows[0], ['id', 'dove', 'it', 'en', 'de']);
  const row = rows.find((r) => r[0] === 'block.b-dpi-quiz.answers.a-ce.text');
  assert.match(row[1], /^Lezione 02 · Quiz · Risposta · 1$/);
  assert.deepEqual(row.slice(2), ['Marcatura CE', 'CE marking', '']);

  // Il traduttore compila il tedesco e aggiunge una riga sconosciuta e una colonna in più
  const translated = rows.map((r, i) => {
    if (i === 0) return [...r, 'note'];
    if (r[0] === 'block.b-dpi-quiz.answers.a-ce.text') return [r[0], r[1], r[2], r[3], 'CE-Kennzeichnung', 'x'];
    if (r[0] === 'lesson.dpi.title') return [r[0], r[1], r[2], r[3], 'PSA und besondere Risiken', ''];
    if (r[0] === 'block.b-dpi-quiz.question') return [r[0], r[1], r[2], r[3], '<p>Welche Anforderung; muss PSA erfüllen?</p>', ''];
    return r;
  }).concat([['block.inesistente.html', '', '', '', 'x']]);
  const back = translated.map((r) => r.map((c) => (/[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(';')).join('\n');
  const result = translationsFromCsv(withDe, blockDefinitions, back);
  assert.deepEqual(result.unknown, ['block.inesistente.html']);
  assert.deepEqual(result.ignoredColumns, ['note']);
  assert.equal(result.updates.length, 3, 'solo le celle cambiate');
  const entries = translationEntries(withDe, blockDefinitions);
  const next = cmd.applyTranslations(withDe, result.updates, entries);
  const quiz = next.lessons[1].blocks.find((b) => b.id === 'b-dpi-quiz');
  assert.equal(quiz.answers[0].text.de, 'CE-Kennzeichnung');
  assert.equal(quiz.question.de, '<p>Welche Anforderung; muss PSA erfüllen?</p>');
  assert.equal(next.lessons[1].title.de, 'PSA und besondere Risiken');
  assert.equal(quiz.answers[0].text.it, 'Marcatura CE', 'le altre lingue restano');
  assert.equal(withDe.lessons[1].title.de, undefined, "l'originale non cambia");

  assert.deepEqual(translationsFromCsv(withDe, blockDefinitions, 'a;b\n1;2').errors, ['Manca la colonna «id» nella prima riga.']);
});
