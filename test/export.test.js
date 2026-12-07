import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { EXAMPLE, copyExample, tempDir, unzipList, unzipText } from './helpers.js';
import { exportCourse } from '../src/export/package.js';
import { writeZip, crc32 } from '../src/export/zip.js';
import { execFileSync } from 'node:child_process';

/** Nomi dei file letti dalla directory centrale dello ZIP (unzip di macOS non mostra bene l'UTF-8). */
function zipNames(buffer) {
  const names = [];
  for (let i = 0; i + 46 <= buffer.length; i += 1) {
    if (buffer.readUInt32LE(i) !== 0x02014b50) continue;
    const flags = buffer.readUInt16LE(i + 8);
    const length = buffer.readUInt16LE(i + 28);
    names.push({ name: buffer.subarray(i + 46, i + 46 + length).toString('utf8'), utf8Flag: Boolean(flags & 0x0800) });
    i += 45 + length;
  }
  return names;
}

function courseDataFrom(zip) {
  const js = unzipText(zip, 'course-data.js');
  return JSON.parse(js.match(/^window\.COURSE_DATA=(.*);\s*$/s)[1]);
}

for (const [target, version] of [['scorm12', '1.2'], ['scorm2004', '2004']]) {
  test(`export ${target}: contenuto del pacchetto`, async () => {
    const out = path.join(await tempDir(), `corso-${target}.zip`);
    const result = await exportCourse({ projectDir: EXAMPLE, target, outputPath: out });
    assert.equal(result.outputPath, out);

    const files = unzipList(out);
    assert.equal(files[0], 'imsmanifest.xml', 'il manifest è il primo file');
    for (const name of ['player.html', 'player.css', 'player.js', 'theme.css', 'course-data.js', 'RUNTIME-LICENSE.txt', 'media/cartello.svg']) {
      assert.ok(files.includes(name), `${name} mancante`);
    }
    execFileSync('unzip', ['-tq', out]);

    const manifest = unzipText(out, 'imsmanifest.xml');
    assert.match(manifest, version === '1.2' ? /<schemaversion>1\.2<\/schemaversion>/ : /<schemaversion>2004 4th Edition<\/schemaversion>/);
    assert.match(manifest, /identifier="MANIFEST-corso-sicurezza-base"/);
    assert.match(manifest, /Sicurezza sul lavoro — Formazione generale/);
    for (const name of files.filter((f) => f !== 'imsmanifest.xml')) assert.ok(manifest.includes(`<file href="${name}"/>`), `${name} non elencato nel manifest`);

    const data = courseDataFrom(out);
    assert.equal(data.scorm.version, version);
    assert.deepEqual(data.languages, ['it', 'en']);
    assert.equal(data.lessons.length, 2);
    assert.equal(data.lessons[1].minTimeSeconds, 60);
    assert.ok(data.lessons.every((l) => l.blocks.every((b) => !('label' in b))), "le etichette interne dell'editor non finiscono nel pacchetto");

    const theme = unzipText(out, 'theme.css');
    assert.match(theme, /--oss-primary: #ffb320;/);
    assert.match(theme, /CSS personalizzato del corso di esempio/);
    for (const name of ['player.html', 'player.css', 'player.js']) {
      assert.match(unzipText(out, name), /Output Exception|RUNTIME-LICENSE/, `${name}: nota di licenza mancante`);
    }
  });
}

test('export: rifiuta progetti non validi con l\'elenco degli errori', async () => {
  const dir = await copyExample();
  const lessonPath = path.join(dir, 'lessons/dpi.json');
  const lesson = JSON.parse(await fs.readFile(lessonPath, 'utf8'));
  lesson.blocks[1].answers = [lesson.blocks[1].answers[0]];
  await fs.writeFile(lessonPath, JSON.stringify(lesson));
  await assert.rejects(
    exportCourse({ projectDir: dir, target: 'scorm2004', outputPath: path.join(dir, '..', 'x.zip') }),
    (error) => error.validation?.some((e) => /almeno due risposte/.test(e))
  );
});

test('export: media mancanti o fuori dalla cartella del progetto', async () => {
  const dir = await copyExample();
  await fs.rm(path.join(dir, 'media/cartello.svg'));
  await assert.rejects(exportCourse({ projectDir: dir, target: 'scorm12', outputPath: path.join(dir, '..', 'x.zip') }), /File media mancanti:\n- media\/cartello.svg/);

  const lessonPath = path.join(dir, 'lessons/introduzione.json');
  const lesson = JSON.parse(await fs.readFile(lessonPath, 'utf8'));
  lesson.blocks[1].src = { it: '../../segreto.png' };
  await fs.writeFile(lessonPath, JSON.stringify(lesson));
  await assert.rejects(exportCourse({ projectDir: dir, target: 'scorm12', outputPath: path.join(dir, '..', 'x.zip') }), /Percorso media non valido/);
});

test('export html: niente manifest, player senza LMS', async () => {
  const out = path.join(await tempDir(), 'corso-html.zip');
  await exportCourse({ projectDir: EXAMPLE, target: 'html', outputPath: out });
  const files = unzipList(out);
  assert.ok(!files.includes('imsmanifest.xml'));
  assert.equal(courseDataFrom(out).scorm.version, 'none');
});

test('zip: file grandi non compressi e nomi UTF-8 leggibili da unzip', async () => {
  const dir = await tempDir();
  const big = path.join(dir, 'video.mp4');
  const buffer = Buffer.alloc(3 * 1024 * 1024 + 17);
  for (let i = 0; i < buffer.length; i += 1) buffer[i] = (i * 31) & 255;
  await fs.writeFile(big, buffer);
  const text = path.join(dir, 'testo.txt');
  await fs.writeFile(text, 'perché '.repeat(1000));
  const out = path.join(dir, 'prova.zip');
  await writeZip(out, [{ name: 'media/video.mp4', path: big }, { name: 'media/àccento.txt', path: text }]);
  execFileSync('unzip', ['-tq', out]);
  assert.deepEqual(zipNames(await fs.readFile(out)), [
    { name: 'media/video.mp4', utf8Flag: true },
    { name: 'media/àccento.txt', utf8Flag: true }
  ]);
  const extracted = execFileSync('unzip', ['-p', out, 'media/video.mp4'], { maxBuffer: 16 * 1024 * 1024 });
  assert.equal(crc32(extracted), crc32(buffer));
  assert.equal(crc32(Buffer.from('123456789')), 0xcbf43926);
});
