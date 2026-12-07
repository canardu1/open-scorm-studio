/**
 * Esporta il corso di esempio in SCORM 1.2, SCORM 2004 e HTML.
 * Uso: npm run export:example  →  out/esempio-scorm12.zip, out/esempio-scorm2004.zip, out/esempio-html.zip
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportCourse } from '../src/export/package.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectDir = path.join(root, 'examples', 'sicurezza-base.rqcourse');
for (const target of ['scorm12', 'scorm2004', 'html']) {
  const outputPath = path.join(root, 'out', `esempio-${target}.zip`);
  await exportCourse({ projectDir, target, outputPath });
  console.log(`${target}: ${path.relative(root, outputPath)}`);
}
