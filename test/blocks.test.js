/** Regole dei blocchi della fase 3 (senza DOM). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { blockDefinitions } from '../src/blocks/definitions.js';
import { createBlock, validateBlock, translatableTexts, mediaPaths } from '../src/blocks/schema.js';
import { parseVideoUrl, embedUrl } from '../src/blocks/video/definition.js';
import finalTest, { drawQuestions, startAttempt, submitAttempt } from '../src/blocks/final-test/definition.js';
import { encodeState, decodeState, emptyState } from '../src/player/state.js';
import { formatResponse, resultValue } from '../src/player/scorm-client.js';

const def = (type) => blockDefinitions.get(type);
const ctx = { languages: ['it', 'en'], defaultLanguage: 'it' };

test('catalogo: undici tipi di blocco, tutti creabili con valori validi o con errori chiari', () => {
  const types = blockDefinitions.all().map((d) => d.type);
  assert.deepEqual(types, ['text', 'image', 'video', 'audio', 'callout', 'accordion', 'tabs', 'flashcards', 'quiz', 'final-test', 'html']);
  for (const d of blockDefinitions.all()) {
    const block = createBlock(d, { lang: 'it' });
    assert.ok(Array.isArray(validateBlock(d, block, ctx)), d.type);
    assert.equal(d.isComplete(block, {}), false, `${d.type}: non completato senza stato`);
  }
});

test('video: link YouTube e Vimeo riconosciuti', () => {
  assert.deepEqual(parseVideoUrl('https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=10'), { provider: 'youtube', id: 'aqz-KE-bpKQ' });
  assert.deepEqual(parseVideoUrl('https://youtu.be/aqz-KE-bpKQ'), { provider: 'youtube', id: 'aqz-KE-bpKQ' });
  assert.deepEqual(parseVideoUrl('https://www.youtube.com/shorts/aqz-KE-bpKQ'), { provider: 'youtube', id: 'aqz-KE-bpKQ' });
  assert.deepEqual(parseVideoUrl('https://vimeo.com/76979871'), { provider: 'vimeo', id: '76979871', hash: '' });
  assert.deepEqual(parseVideoUrl('https://vimeo.com/76979871/abc123def'), { provider: 'vimeo', id: '76979871', hash: 'abc123def' });
  assert.deepEqual(parseVideoUrl('https://player.vimeo.com/video/76979871?h=ff00'), { provider: 'vimeo', id: '76979871', hash: 'ff00' });
  assert.equal(parseVideoUrl('https://example.com/video.mp4'), null);
  assert.match(embedUrl(parseVideoUrl('https://youtu.be/aqz-KE-bpKQ'), { lang: 'en' }), /youtube-nocookie\.com\/embed\/aqz-KE-bpKQ\?enablejsapi=1.*hl=en/);
  assert.match(embedUrl(parseVideoUrl('https://vimeo.com/1/xyz')), /player\.vimeo\.com\/video\/1\?h=xyz&api=1/);

  const video = { ...createBlock(def('video'), { lang: 'it' }), source: 'vimeo', url: { it: 'https://youtu.be/aqz-KE-bpKQ' } };
  assert.match(validateBlock(def('video'), video, ctx).join(), /YouTube/);
  video.url.it = 'https://vimeo.com/1';
  assert.deepEqual(validateBlock(def('video'), video, ctx), []);
  assert.equal(def('video').isComplete({ requireFull: true }, { viewed: true }), false);
  assert.equal(def('video').isComplete({ requireFull: true }, { viewed: true, ended: true }), true);
  assert.equal(def('video').isComplete({ requireFull: false }, { viewed: true }), true);
  assert.deepEqual(mediaPaths(def('video'), { ...video, src: { it: 'media/a.mp4', en: 'media/b.mp4' }, poster: 'media/p.jpg' }).sort(), ['media/a.mp4', 'media/b.mp4', 'media/p.jpg']);
});

test('accordion, tab, flashcard: completamento visto oppure tutti aperti', () => {
  for (const [type, list] of [['accordion', 'items'], ['tabs', 'items'], ['flashcards', 'cards']]) {
    const block = createBlock(def(type), { lang: 'it' });
    const ids = block[list].map((item) => item.id);
    assert.ok(ids.length >= 2);
    assert.equal(def(type).isComplete(block, { viewed: true }), true, type);
    block.requireAll = true;
    assert.equal(def(type).isComplete(block, { viewed: true, opened: ids.slice(1) }), false, type);
    assert.equal(def(type).isComplete(block, { viewed: true, opened: ids }), true, type);
    assert.equal(translatableTexts(def(type), block).length, ids.length * 2, type);
  }
});

test('HTML libero: conta nel punteggio solo se richiesto', () => {
  const html = def('html');
  const block = { ...createBlock(html, { lang: 'it' }), id: 'b-html' };
  assert.equal(html.isScored(block), false);
  assert.equal(html.score(block, { attempts: 1, fraction: 0.5 }), null);
  block.graded = true;
  const result = html.score(block, { attempts: 1, fraction: 0.8 });
  assert.equal(result.fraction, 0.8);
  assert.equal(result.interaction.type, 'numeric');
  assert.equal(result.interaction.result, 'neutral');
  assert.equal(formatResponse(result.interaction, result.interaction.response, '1.2'), '80');
  assert.equal(resultValue('incorrect', '1.2'), 'wrong');
  assert.equal(resultValue('neutral', '2004'), 'neutral');
  block.completeWhen = 'api';
  assert.equal(html.isComplete(block, { viewed: true }), false);
  assert.equal(html.isComplete(block, { viewed: true, completed: true }), true);
});

function testBlock(overrides = {}) {
  const q = (id, correct) => ({ id, variant: 'single', question: { it: id }, answers: [{ id: 'si', text: { it: 'Sì' }, correct: correct === 'si' }, { id: 'no', text: { it: 'No' }, correct: correct === 'no' }] });
  return { id: 'b-test', type: 'final-test', drawCount: 0, shuffleQuestions: false, passThreshold: 75, attempts: 3, retryWrongOnly: false, showCorrect: false, weight: 1, intro: { it: '' },
    questions: [q('q1', 'si'), q('q2', 'si'), q('q3', 'no'), q('q4', 'no')], ...overrides };
}

test('verifica finale: estrazione delle domande', () => {
  assert.deepEqual(drawQuestions(testBlock()), ['q1', 'q2', 'q3', 'q4']);
  let seed = 0.3;
  const random = () => (seed = (seed * 9301 + 0.49297) % 1);
  const drawn = drawQuestions(testBlock({ drawCount: 2 }), random);
  assert.equal(drawn.length, 2);
  assert.equal(new Set(drawn).size, 2);
  assert.deepEqual(validateBlock(finalTest, testBlock({ drawCount: 9 }), ctx), ['drawCount: ci sono solo 4 domande']);
});

test('verifica finale: tentativi, soglia e interactions per domanda', () => {
  const block = testBlock();
  let state = { ...startAttempt(block, {}) };
  state.selected = { q1: ['si'], q2: ['si'], q3: ['si'], q4: ['si'] };
  state = { ...state, ...submitAttempt(block, state) };
  assert.equal(state.fraction, 0.5);
  assert.equal(finalTest.isPassed(block, state), false);
  assert.equal(finalTest.isFinal(block, state), false);
  const result = finalTest.score(block, state);
  assert.equal(result.interactions.length, 4);
  assert.deepEqual(result.interactions.map((i) => i.result), ['correct', 'correct', 'incorrect', 'incorrect']);
  assert.equal(result.interactions[0].id, 'b-test.q1');

  // Secondo tentativo, tutte le domande di nuovo
  state = { ...state, ...startAttempt(block, state) };
  assert.deepEqual(state.draw, ['q1', 'q2', 'q3', 'q4']);
  state.selected = { q1: ['si'], q2: ['si'], q3: ['no'], q4: ['si'] };
  state = { ...state, ...submitAttempt(block, state) };
  assert.equal(state.fraction, 0.75);
  assert.equal(finalTest.isPassed(block, state), true);
  assert.equal(finalTest.isComplete(block, state), true);
});

test('verifica finale: ripeti solo le sbagliate e tentativi esauriti', () => {
  const block = testBlock({ retryWrongOnly: true, attempts: 2 });
  let state = { ...startAttempt(block, {}) };
  state.selected = { q1: ['si'], q2: ['no'], q3: ['si'], q4: ['no'] };
  state = { ...state, ...submitAttempt(block, state) };
  assert.equal(state.fraction, 0.5);
  state = { ...state, ...startAttempt(block, state) };
  assert.deepEqual(state.draw, ['q2', 'q3'], 'solo le sbagliate');
  state.selected = { q2: ['si'], q3: ['si'] };
  state = { ...state, ...submitAttempt(block, state) };
  assert.equal(state.fraction, 0.75, 'le giuste del primo tentativo restano');
  assert.equal(finalTest.score(block, state).interactions.length, 2, 'interactions solo per le domande riproposte');
  assert.equal(finalTest.isPassed(block, state), true);

  const failing = testBlock({ attempts: 1 });
  let s = { ...startAttempt(failing, {}), selected: {} };
  s = { ...s, ...submitAttempt(failing, s) };
  assert.equal(finalTest.isPassed(failing, s), false);
  assert.equal(finalTest.isFinal(failing, s), true, 'tentativi esauriti: esito definitivo');
  assert.equal(finalTest.isComplete(failing, s), true, 'la lezione non resta bloccata');
});

test('verifica finale: il vero/falso delle domande resta coerente', () => {
  const block = testBlock();
  block.questions[0].variant = 'truefalse';
  finalTest.normalize(block, { lang: 'it' });
  assert.deepEqual(block.questions[0].answers.map((a) => a.id), ['true', 'false']);
  assert.deepEqual(validateBlock(finalTest, block, ctx), []);
});

test('stato salvato: le nuove chiavi fanno andata e ritorno', () => {
  const state = emptyState();
  state.blocks['b-test'] = { viewed: true, set: ['q1', 'q2'], draw: ['q2'], results: { q1: 1, q2: 0 }, attempts: 1, fraction: 0.5, running: true, selected: { q2: ['si'] } };
  state.blocks['b-html'] = { viewed: true, completed: true, fraction: 1, attempts: 2 };
  state.blocks['b-carte'] = { viewed: true, opened: ['c1', 'c2'] };
  const decoded = decodeState(encodeState(state).data);
  assert.deepEqual(decoded.blocks, state.blocks);
});
