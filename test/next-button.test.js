/** Pulsante «Lezione successiva»: finché la lezione non è completata dice cosa manca e si riempie. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';
import { EXAMPLE, tempDir, unzipTo } from './helpers.js';
import { exportCourse } from '../src/export/package.js';

test('lezione con tempo minimo: il pulsante spiega l\'attesa e si sblocca', async () => {
  const dir = await tempDir();
  const project = path.join(dir, 'corso.scormstudio');
  await fs.cp(EXAMPLE, project, { recursive: true });
  const lessonFile = path.join(project, 'lessons', 'introduzione.json');
  const lesson = JSON.parse(await fs.readFile(lessonFile, 'utf8'));
  lesson.minTimeSeconds = 30;
  await fs.writeFile(lessonFile, JSON.stringify(lesson, null, 2));
  const zip = path.join(dir, 'html.zip');
  await exportCourse({ projectDir: project, target: 'html', outputPath: zip });
  const root = unzipTo(zip, path.join(dir, 'pkg'));

  const vc = new VirtualConsole();
  const html = await fs.readFile(path.join(root, 'player.html'), 'utf8');
  const { window } = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://corsi.example/c/player.html', virtualConsole: vc });
  // Senza IntersectionObserver il player segna subito tutti i blocchi come visti: qui non li vede nessuno.
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.eval(await fs.readFile(path.join(root, 'course-data.js'), 'utf8'));
  window.eval(await fs.readFile(path.join(root, 'player.js'), 'utf8'));
  const { runtime } = window.RQ_PLAYER;
  try {
  runtime.setLanguage?.('it');
  const doc = window.document;
  const button = () => doc.querySelector('.oss-next');
  const label = () => doc.querySelector('.oss-next-label').textContent;
  const first = runtime.course.lessons[0];

  assert.equal(button().disabled, true);
  assert.ok(button().classList.contains('is-waiting'));
  assert.match(label(), /Completa le attività \(0\/2\) · mancano 30s/);
  assert.equal(doc.querySelector('.oss-time').getAttribute('role'), null, 'il conto alla rovescia non è una regione live');
  assert.match(doc.querySelector('.oss-sr-only').textContent, /almeno 30s/);

  for (const block of first.blocks) runtime.markViewed(block.id);
  assert.equal(label(), 'Lezione successiva tra 30s');

  // Il player aggiorna il pulsante a ogni secondo.
  const tick = () => new Promise((r) => window.setTimeout(r, 1100));
  runtime.addTime({ active: 15 });
  await tick();
  assert.match(label(), /^Lezione successiva tra 1[0-5]s$/);
  const fill = parseFloat(doc.querySelector('.oss-next-fill').style.width);
  assert.ok(fill >= 50 && fill < 70, 'pulsante riempito a metà circa: ' + fill);

  runtime.addTime({ active: 15 });
  await tick();
  assert.equal(button().disabled, false);
  assert.equal(label(), 'Lezione successiva');
  assert.equal(doc.querySelector('.oss-sr-only').textContent, 'Puoi passare alla lezione successiva.');
  } finally {
    window.close();
  }
});

test('lezione con un video da finire: il pulsante dice quanto manca e segue il video', async () => {
  const dir = await tempDir();
  const project = path.join(dir, 'corso.scormstudio');
  await fs.cp(EXAMPLE, project, { recursive: true });
  await fs.writeFile(path.join(project, 'media', 'clip.mp4'), 'finto');
  const lessonFile = path.join(project, 'lessons', 'introduzione.json');
  const lesson = JSON.parse(await fs.readFile(lessonFile, 'utf8'));
  lesson.minTimeSeconds = 0;
  lesson.blocks = [{ id: 'b-clip', type: 'video', label: '', cssClass: '', source: 'file', src: { it: 'media/clip.mp4' }, url: {}, poster: '', captions: {}, title: {}, requireFull: true }];
  await fs.writeFile(lessonFile, JSON.stringify(lesson, null, 2));
  const zip = path.join(dir, 'html.zip');
  await exportCourse({ projectDir: project, target: 'html', outputPath: zip });
  const root = unzipTo(zip, path.join(dir, 'pkg'));

  const html = await fs.readFile(path.join(root, 'player.html'), 'utf8');
  const { window } = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://corsi.example/c/player.html', virtualConsole: new VirtualConsole() });
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.eval(await fs.readFile(path.join(root, 'course-data.js'), 'utf8'));
  window.eval(await fs.readFile(path.join(root, 'player.js'), 'utf8'));
  const { runtime } = window.RQ_PLAYER;
  try {
    runtime.setLanguage?.('it');
    const doc = window.document;
    const label = () => doc.querySelector('.oss-next-label').textContent;
    const tick = () => new Promise((r) => window.setTimeout(r, 1100));
    runtime.markViewed('b-clip');
    await tick();
    assert.equal(label(), 'Guarda il video fino alla fine per proseguire', 'durata non ancora nota');

    const video = doc.querySelector('video');
    let now = 0;
    Object.defineProperty(video, 'duration', { get: () => 150 });
    Object.defineProperty(video, 'currentTime', { get: () => now, set: (v) => { now = v; } });
    video.dispatchEvent(new window.Event('loadedmetadata'));
    for (now = 1; now <= 30; now += 1) video.dispatchEvent(new window.Event('timeupdate'));
    await tick();
    assert.equal(label(), 'Guarda il video fino alla fine (2:00 rimasti)');
    const fill = parseFloat(doc.querySelector('.oss-next-fill').style.width);
    assert.ok(fill >= 15 && fill <= 25, 'riempito come la parte vista: ' + fill);

    now = 150;
    for (now = 31; now <= 150; now += 1) video.dispatchEvent(new window.Event('timeupdate'));
    video.dispatchEvent(new window.Event('ended'));
    await tick();
    assert.equal(label(), 'Lezione successiva');
    assert.equal(doc.querySelector('.oss-next').disabled, false);
  } finally {
    window.close();
  }
});
