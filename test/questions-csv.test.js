import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, detectSeparator, questionsFromCsv } from '../src/core/questions-csv.js';
import { blockDefinitions } from '../src/blocks/definitions.js';
import { createBlock, validateBlock } from '../src/blocks/schema.js';
import * as cmd from '../src/editor/model/commands.js';

const BOM = String.fromCharCode(0xfeff);

test('CSV: separatori, virgolette e righe vuote', () => {
  assert.equal(detectSeparator('a;b;c\n'), ';');
  assert.equal(detectSeparator('a,b,c'), ',');
  assert.equal(detectSeparator('a\tb'), '\t');
  assert.equal(detectSeparator('"x;y",b,c'), ',');
  assert.deepEqual(parseCsv(BOM + 'a;"b;c";"d ""e"""\r\n\n f ;g\n'), [['a', 'b;c', 'd "e"'], ['f', 'g']]);
  assert.deepEqual(parseCsv('"riga\ndue";x'), [['riga\ndue', 'x']]);
});

test('CSV: domande singole, multiple e vero/falso, con errori per riga', () => {
  const csv = [
    'Domanda;Tipo;Corrette;Risposta 1;Risposta 2;Risposta 3',
    'Chi fornisce i DPI?;singola;1;Il datore di lavoro;Il lavoratore',
    "Quali proteggono l'udito?;;1,2;Cuffie;Tappi;Occhiali",
    'I DPI si prestano?;vf;F',
    'Il casco protegge la testa;;V',
    ';singola;1;a;b',
    'Troppe corrette;singola;1,2;a;b',
    'Numero sbagliato;;4;a;b',
    'Tipo strano;boh;1;a;b',
    '<b>HTML</b>?;;2;no;sì'
  ].join('\n');
  const { questions, errors } = questionsFromCsv(csv);
  assert.deepEqual(questions.map((q) => q.variant), ['single', 'multiple', 'truefalse', 'truefalse', 'single']);
  assert.deepEqual(questions[1].answers.map((a) => a.correct), [true, true, false]);
  assert.deepEqual(questions[2].answers.map((a) => [a.id, a.correct]), [['true', false], ['false', true]]);
  assert.equal(questions[4].question, '<p>&lt;b&gt;HTML&lt;/b&gt;?</p>');
  assert.equal(errors.length, 4);
  assert.match(errors[0], /^Riga 6: manca il testo/);
  assert.match(errors[1], /^Riga 7: .*multipla/);
  assert.match(errors[2], /^Riga 8: .*da 1 a 2/);
  assert.match(errors[3], /^Riga 9: tipo «boh»/);
});

test('CSV: le domande importate finiscono nella verifica finale, valide e annullabili', () => {
  const def = blockDefinitions.get('final-test');
  const block = { ...createBlock(def, { lang: 'it' }), id: 'b-test', questions: [] };
  const project = { course: { defaultLanguage: 'it', languages: ['it', 'en'] }, lessons: [{ id: 'l1', title: { it: 'L' }, blocks: [block] }] };
  const { questions } = questionsFromCsv('Chi fornisce i DPI?;;1;Datore;Lavoratore\nCasco obbligatorio?;vf;V');
  const next = cmd.appendListItems(project, 'b-test', 'questions', questions, { lang: 'en' });
  const imported = next.lessons[0].blocks[0];
  assert.equal(imported.questions.length, 2);
  assert.deepEqual(imported.questions[0].question, { en: '<p>Chi fornisce i DPI?</p>' });
  assert.deepEqual(imported.questions[0].answers[0].text, { en: 'Datore' });
  assert.ok(imported.questions[0].answers[0].id.startsWith('i-'));
  assert.deepEqual(imported.questions[1].answers.map((a) => a.id), ['true', 'false']);
  assert.deepEqual(validateBlock(def, imported, { languages: ['it', 'en'], defaultLanguage: 'en' }), []);
  assert.equal(project.lessons[0].blocks[0].questions.length, 0, "l'originale non cambia");

  const moved = cmd.moveListItem(next, 'b-test', 'questions', 1, 0);
  assert.equal(moved.lessons[0].blocks[0].questions[0].variant, 'truefalse');
  const nested = cmd.addListItem(next, 'b-test', ['questions', 0, 'answers'], { lang: 'it' });
  assert.equal(nested.lessons[0].blocks[0].questions[0].answers.length, 3);
});
