import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeState, decodeState, emptyState } from '../src/player/state.js';

function bigState(blockCount) {
  const state = emptyState();
  state.lang = 'it';
  state.current = 'lezione-1';
  state.open = 1234.5;
  state.active = 999;
  for (let l = 0; l < 20; l += 1) state.lessons['lezione-' + l] = { active: 300 + l, done: l < 15 };
  for (let i = 0; i < blockCount; i += 1) {
    // id casuali: si comprimono male, come nei progetti veri
    const id = 'b-' + Math.random().toString(36).slice(2, 10);
    state.blocks[id] = i % 10 === 0
      ? { viewed: true, attempts: 1, correct: true, selected: ['i-' + Math.random().toString(36).slice(2, 10)] }
      : { viewed: true };
  }
  return state;
}

test('stato: andata e ritorno', () => {
  const state = emptyState();
  state.lang = 'en';
  state.current = 'dpi';
  state.open = 100.4;
  state.active = 80.6;
  state.lessons = { introduzione: { active: 50, done: true }, dpi: { active: 30, done: false } };
  state.blocks = { a: { viewed: true }, q: { viewed: true, attempts: 2, correct: false, selected: ['x', 'y'] } };
  const { data, level, fits } = encodeState(state);
  assert.equal(level, 0);
  assert.ok(fits);
  const back = decodeState(data);
  assert.equal(back.lang, 'en');
  assert.equal(back.current, 'dpi');
  assert.equal(back.open, 100);
  assert.equal(back.active, 81);
  assert.deepEqual(back.lessons, { introduzione: { active: 50, done: true }, dpi: { active: 30, done: false } });
  // i valori false non vengono salvati: leggere "correct" mancante equivale a false
  assert.deepEqual(back.blocks.q, { viewed: true, attempts: 2, selected: ['x', 'y'] });
  assert.deepEqual(back.blocks.a, { viewed: true });
});

test('stato: dati illeggibili o di un altro formato ripartono da zero', () => {
  assert.deepEqual(decodeState('non json'), emptyState());
  assert.deepEqual(decodeState('~@@@'), emptyState());
  assert.deepEqual(decodeState(JSON.stringify({ f: 99 })), emptyState());
  assert.deepEqual(decodeState(''), emptyState());
});

test('stato: oltre il limite SCORM 1.2 rinuncia ai dettagli, non ai progressi', () => {
  const state = bigState(400);
  const full = encodeState(state, { limit: 1e9 });
  assert.ok(full.data.length > 4096, 'lo stato di prova deve superare 4.096 caratteri senza riduzioni');

  const droppable = (id) => !state.blocks[id].attempts;
  const reduced = encodeState(state, { limit: 4096, droppable });
  assert.ok(reduced.fits, `dimensione ${reduced.data.length}`);
  assert.equal(reduced.level, 2);
  const back = decodeState(reduced.data);
  assert.equal(Object.keys(back.lessons).length, 20, 'i tempi e i completamenti delle lezioni restano');
  const scored = Object.keys(state.blocks).filter((id) => state.blocks[id].attempts);
  for (const id of scored) assert.equal(back.blocks[id].correct, true, 'gli esiti delle domande restano');
});
