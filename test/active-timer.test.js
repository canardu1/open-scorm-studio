import test from 'node:test';
import assert from 'node:assert/strict';
import { ActiveTimer } from '../src/player/active-timer.js';

function clock() {
  let now = 0;
  return { now: () => now, advance: (ms) => { now += ms; } };
}

function run(timer, c, seconds) {
  let open = 0;
  let active = 0;
  for (let i = 0; i < seconds; i += 1) {
    c.advance(1000);
    const step = timer.tick();
    open += step.open;
    active += step.active;
  }
  return { open, active };
}

test('tempo attivo: si ferma dopo il tempo di inattività', () => {
  const c = clock();
  const timer = new ActiveTimer({ idleMs: 60_000, now: c.now });
  const r = run(timer, c, 180);
  assert.equal(r.open, 180);
  assert.equal(r.active, 60);
});

test('tempo attivo: le interazioni lo tengono acceso', () => {
  const c = clock();
  const timer = new ActiveTimer({ idleMs: 60_000, now: c.now });
  let active = 0;
  for (let i = 0; i < 4; i += 1) {
    active += run(timer, c, 50).active;
    timer.activity();
  }
  assert.equal(active, 200);
});

test('tempo attivo: pagina nascosta non conta', () => {
  const c = clock();
  const timer = new ActiveTimer({ idleMs: 60_000, now: c.now });
  timer.setVisible(false);
  const r = run(timer, c, 30);
  assert.equal(r.open, 30);
  assert.equal(r.active, 0);
});

test('tempo attivo: un video in riproduzione conta anche senza interazioni', () => {
  const c = clock();
  const timer = new ActiveTimer({ idleMs: 60_000, now: c.now });
  timer.setMediaPlaying(true);
  assert.equal(run(timer, c, 300).active, 300);
  timer.setMediaPlaying(false);
  assert.equal(run(timer, c, 120).active, 60);
});

test('tempo attivo: un salto lungo (computer in stop) conta al massimo pochi secondi', () => {
  const c = clock();
  const timer = new ActiveTimer({ idleMs: 60_000, now: c.now, maxStepMs: 5000 });
  c.advance(3_600_000);
  const step = timer.tick();
  assert.equal(step.open, 5);
  assert.equal(step.active, 0);
});
