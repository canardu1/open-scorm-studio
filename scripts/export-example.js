/**
 * Esporta i corsi di esempio in SCORM 1.2, SCORM 2004 e HTML.
 * Uso: npm run export:example  →  out/esempio-*.zip (corso base) e out/catalogo-*.zip (tutti i blocchi)
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportCourse } from '../src/export/package.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const courses = { esempio: 'sicurezza-base.scormstudio', catalogo: 'catalogo-completo.scormstudio' };
for (const [name, folder] of Object.entries(courses)) {
  const projectDir = path.join(root, 'examples', folder);
  for (const target of ['scorm12', 'scorm2004', 'html']) {
    const outputPath = path.join(root, 'out', `${name}-${target}.zip`);
    await exportCourse({ projectDir, target, outputPath });
    console.log(`${target}: ${path.relative(root, outputPath)}`);
  }
}
