/**
 * Gate della fase 2: apre l'editor vero (Electron) su una copia del corso di esempio,
 * lo usa con test/ui/editor-flow.js, poi controlla i file salvati su disco e li esporta.
 * Uso: npm run test:ui            (sorgenti)
 *      RQ_APP=<eseguibile> npm run test:ui   (app impacchettata, es. dist/mac-universal/Open SCORM Studio.app/Contents/MacOS/Open SCORM Studio)
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadProject } from '../src/core/project-fs.js';
import { validateProject } from '../src/core/format.js';
import { blockDefinitions } from '../src/blocks/definitions.js';
import { exportCourse } from '../src/export/package.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const work = await fs.mkdtemp(path.join(os.tmpdir(), 'rq-ui-'));
const dir = path.join(work, 'corso.scormstudio');
await fs.cp(path.join(root, 'examples', 'sicurezza-base.scormstudio'), dir, { recursive: true });
const shot = path.join(work, 'editor.png');
const resultFile = path.join(work, 'result.json');

const env = { ...process.env, RQ_OPEN: dir, RQ_SCREENSHOT: shot, RQ_SCRIPT: path.join(root, 'test/ui/editor-flow.js'), RQ_SCRIPT_OUT: resultFile, RQ_USER_DATA: path.join(work, 'user-data'), RQ_SCREENSHOT_DELAY: '500', RQ_UI_LANG: 'it' };
delete env.ELECTRON_RUN_AS_NODE;
const electron = path.join(root, 'node_modules', '.bin', 'electron');
await new Promise((resolve, reject) => {
  const child = process.env.RQ_APP
    ? spawn(path.resolve(process.env.RQ_APP), [], { cwd: work, env, stdio: ['ignore', 'ignore', 'pipe'] })
    : spawn(electron, ['.'], { cwd: root, env, stdio: ['ignore', 'ignore', 'pipe'] });
  const timer = setTimeout(() => { child.kill(); reject(new Error('Electron non ha finito entro 60 secondi')); }, 60000);
  child.on('exit', () => { clearTimeout(timer); resolve(); });
});

const result = JSON.parse(await fs.readFile(resultFile, 'utf8'));
assert.ok(result.ok, result.error);
const ui = result.value;
console.log(ui);
assert.equal(ui.lessonCards, 3);
assert.equal(ui.savedStatus, 'Salvato automaticamente');
assert.deepEqual(ui.afterUndo, ['112', ''], 'annulla: la digitazione ravvicinata in un campo è un solo passo');
assert.deepEqual(ui.afterRedo, ['112', '113']);
assert.ok(ui.slashOpensPicker && ui.slashNotTyped, '«/» apre la griglia dei blocchi');
assert.deepEqual(ui.blockKinds.map((k) => k.split('·')[0].trim()), ['Blocco // Testo', 'Blocco // Quiz', 'Blocco // Testo', 'Blocco // Immagine']);
assert.equal(ui.afterDuplicate, 5);
assert.equal(ui.afterDelete, 4);
assert.equal(ui.englishPlaceholder, 'IT: 112');
assert.equal(ui.finalStatus, 'Salvato automaticamente');

// Quello che si vedeva è stato salvato davvero
const { project } = await loadProject(dir);
const lesson = project.lessons[2];
assert.equal(lesson.id, 'nuova-lezione');
assert.equal(lesson.title.it, 'Emergenze e primo soccorso');
assert.equal(lesson.blocks[0].html.it, '<p>Chiama il 112</p>');
assert.equal(lesson.blocks[1].question.it, '<p>Numero unico di emergenza?</p>');
assert.deepEqual(lesson.blocks[1].answers.map((a) => a.text.it), ['112', '113']);
assert.equal(lesson.blocks[3].type, 'image');

// Il corso modificato si esporta appena si completano i campi obbligatori
lesson.blocks = lesson.blocks.filter((b) => b.type !== 'image' && !(b.type === 'text' && !b.html.it));
assert.deepEqual(validateProject(project, blockDefinitions), []);
const zip = path.join(work, 'export.zip');
await exportCourse({ projectDir: dir, project, target: 'scorm2004', outputPath: zip });
console.log(`\nGate 2 superato. Schermata: ${shot}\nPacchetto: ${zip}`);
