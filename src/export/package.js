/**
 * Export del corso: SCORM 1.2, SCORM 2004 e (dalla fase 4) HTML standalone.
 * Il pacchetto contiene solo il player, i dati del corso, il tema e i media usati.
 */

import fs from 'node:fs/promises';
import { _ } from '../shared/ui-i18n.js';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blockDefinitions } from '../blocks/definitions.js';
import { mediaPaths } from '../blocks/schema.js';
import { validateProject, scormSettings } from '../core/format.js';
import { loadProject } from '../core/project-fs.js';
import { buildThemeCss, usedEmbeddedFonts } from '../shared/themes.js';
import { t } from '../shared/i18n.js';
import { manifestXml } from './manifest.js';
import { writeZip } from './zip.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DEFAULT_PLAYER_DIR = path.join(ROOT, 'build', 'player');
const LICENSE_EXCEPTION = path.join(ROOT, 'LICENSE-output-exception');

export const TARGETS = {
  scorm12: { scormVersion: '1.2', manifest: true },
  scorm2004: { scormVersion: '2004', manifest: true },
  html: { scormVersion: 'none', manifest: false }
};

/** Percorso media sicuro: relativo, dentro la cartella del progetto. */
function safeRelative(rel) {
  const normalized = path.posix.normalize(String(rel).split('\\').join('/'));
  if (!normalized || normalized.startsWith('../') || normalized === '..' || path.posix.isAbsolute(normalized)) {
    throw new Error(_('Percorso media non valido: "{path}" (deve stare dentro la cartella del progetto).', { path: rel }));
  }
  return normalized;
}

/** I separatori di riga Unicode sono validi in JSON ma non in uno script JavaScript vecchio. */
function scriptSafeJson(data) {
  return JSON.stringify(data).replace(/[\u{2028}\u{2029}]/gu, (c) => '\\u' + c.charCodeAt(0).toString(16));
}

/**
 * Dati del corso per il player: niente campi dell'editor (es. etichette interne).
 * Con `preview` (anteprima dell'editor) la lingua è quella in modifica. Le regole per andare avanti
 * restano quelle vere: l'editor apre comunque la lezione selezionata (main.js, listenToEditor).
 */
export function courseData(project, scormVersion, { preview = false, previewLanguage } = {}) {
  const { course, lessons } = project;
  const data = {
    format: 'oss-course-data@1',
    id: course.id,
    title: course.title,
    description: course.description || {},
    languages: course.languages,
    defaultLanguage: course.defaultLanguage,
    languageSelection: course.languageSelection || 'ask',
    logo: course.theme?.logo || '',
    scorm: { ...scormSettings(course), version: scormVersion },
    lessons: lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      minTimeSeconds: lesson.minTimeSeconds || 0,
      advance: lesson.advance || 'free',
      blocks: lesson.blocks.map(({ label, ...block }) => block)
    }))
  };
  if (preview) {
    data.preview = true;
    data.previewLanguage = previewLanguage || course.defaultLanguage;  }
  return data;
}

export function collectMedia(project) {
  const files = new Set();
  for (const lesson of project.lessons) {
    for (const block of lesson.blocks) {
      const def = blockDefinitions.get(block.type);
      if (def) for (const rel of mediaPaths(def, block)) files.add(safeRelative(rel));
    }
  }
  if (project.course.theme?.logo) files.add(safeRelative(project.course.theme.logo));
  return [...files].sort();
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function listFiles(root, current = root) {
  const out = [];
  for (const entry of await fs.readdir(current, { withFileTypes: true })) {
    const full = path.join(current, entry.name);
    if (entry.isDirectory()) out.push(...(await listFiles(root, full)));
    else if (entry.isFile()) out.push(path.relative(root, full).split(path.sep).join('/'));
  }
  return out.sort();
}

/**
 * Esporta il corso.
 *   projectDir  cartella .scormstudio
 *   target      scorm12 | scorm2004 | html
 *   outputPath  file .zip da creare
 *   project     progetto già in memoria (facoltativo; altrimenti viene letto da projectDir)
 */
export async function exportCourse({ projectDir, target, outputPath, project, playerDir = DEFAULT_PLAYER_DIR }) {
  const spec = TARGETS[target];
  if (!spec) throw new Error(_('Formato di export sconosciuto: {target}', { target }));
  if (!project) project = (await loadProject(projectDir)).project;

  const errors = validateProject(project, blockDefinitions);
  if (errors.length) {
    const error = new Error(_('Il corso non è esportabile:') + '\n- ' + errors.join('\n- '));
    error.validation = errors;
    throw error;
  }
  if (!(await exists(path.join(playerDir, 'player.js')))) {
    throw new Error(_('Player non trovato: esegui "npm run build:player".'));
  }

  const media = collectMedia(project);
  const missing = [];
  for (const rel of media) if (!(await exists(path.join(projectDir, rel)))) missing.push(rel);
  if (missing.length) throw new Error(_('File media mancanti:') + '\n- ' + missing.join('\n- '));

  const staging = await fs.mkdtemp(path.join(os.tmpdir(), 'oss-export-'));
  try {
    for (const file of ['player.html', 'player.css', 'player.js']) {
      await fs.copyFile(path.join(playerDir, file), path.join(staging, file));
    }
    await fs.copyFile(LICENSE_EXCEPTION, path.join(staging, 'RUNTIME-LICENSE.txt'));
    for (const rel of media) {
      await fs.mkdir(path.join(staging, path.dirname(rel)), { recursive: true });
      await fs.copyFile(path.join(projectDir, rel), path.join(staging, rel));
    }

    for (const font of usedEmbeddedFonts(project.course.theme)) {
      await fs.mkdir(path.join(staging, 'fonts'), { recursive: true });
      for (const { file } of font.files) await fs.copyFile(path.join(playerDir, 'fonts', file), path.join(staging, 'fonts', file));
    }
    const customCssPath = path.join(projectDir, 'theme', 'custom.css');
    const customCss = (await exists(customCssPath)) ? await fs.readFile(customCssPath, 'utf8') : '';
    await fs.writeFile(path.join(staging, 'theme.css'), buildThemeCss(project.course.theme, customCss), 'utf8');

    const data = courseData(project, spec.scormVersion);
    await fs.writeFile(path.join(staging, 'course-data.js'), `window.COURSE_DATA=${scriptSafeJson(data)};\n`, 'utf8');

    if (spec.manifest) {
      const files = await listFiles(staging);
      const title = t(project.course.title, project.course.defaultLanguage);
      await fs.writeFile(
        path.join(staging, 'imsmanifest.xml'),
        manifestXml({ id: project.course.id, title, version: spec.scormVersion, files }),
        'utf8'
      );
    }

    const files = await listFiles(staging);
    // imsmanifest.xml per primo: alcuni LMS controllano solo l'inizio dell'archivio.
    files.sort((a, b) => (a === 'imsmanifest.xml' ? -1 : b === 'imsmanifest.xml' ? 1 : 0));
    await writeZip(outputPath, files.map((name) => ({ name, path: path.join(staging, name) })));
    return { outputPath, files, media };
  } finally {
    await fs.rm(staging, { recursive: true, force: true });
  }
}
