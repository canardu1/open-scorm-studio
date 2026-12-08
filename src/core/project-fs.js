/**
 * Lettura e scrittura della cartella di progetto (Node / processo main di Electron).
 *
 * Il salvataggio è incrementale: `ProjectStore` ricorda il contenuto scritto per
 * ogni file e riscrive solo quelli cambiati, con scrittura atomica (file temporaneo
 * + rename), così un crash durante il salvataggio non lascia file a metà.
 */

import fs from 'node:fs/promises';
import { _ } from '../shared/ui-i18n.js';
import path from 'node:path';
import { SCHEMA_VERSION, lessonFile, newCourse, newLesson } from './format.js';
import { migrateCourse, migrateLesson, linkLessons } from './migrations.js';

export function serialize(data) {
  return JSON.stringify(data, null, 2) + '\n';
}

async function writeAtomic(filePath, content) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const temp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(temp, content, 'utf8');
  await fs.rename(temp, filePath);
}

async function readJson(filePath, label) {
  let raw;
  try {
    raw = await fs.readFile(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(_('{file}: file non trovato.', { file: label }));
    throw error;
  }
  try {
    return { raw, data: JSON.parse(raw) };
  } catch (error) {
    throw new Error(_('{file}: JSON non valido ({error}).', { file: label, error: error.message }));
  }
}

/** Divide il progetto in memoria nei file da scrivere: Map(percorsoRelativo → contenuto). */
export function projectFiles(project) {
  const files = new Map();
  const course = { ...project.course, schemaVersion: SCHEMA_VERSION, lessons: project.lessons.map((l) => l.id) };
  files.set('course.json', serialize(course));
  for (const lesson of project.lessons) {
    files.set(lessonFile(lesson.id), serialize({ ...lesson, schemaVersion: SCHEMA_VERSION }));
  }
  return files;
}

export class ProjectStore {
  constructor(dir) {
    this.dir = dir;
    /** contenuto dell'ultimo salvataggio o della lettura, per file */
    this.snapshot = new Map();
  }

  /** Legge course.json e le lezioni nell'ordine di course.lessons, applicando le migrazioni. */
  async load() {
    const { raw: courseRaw, data: courseData } = await readJson(path.join(this.dir, 'course.json'), 'course.json');
    const course = migrateCourse(courseData);
    if (!Array.isArray(course.lessons)) throw new Error(_('course.json: "lessons" deve essere un elenco di id.'));
    this.snapshot = new Map([['course.json', courseRaw]]);

    const lessons = [];
    for (const id of course.lessons) {
      const rel = lessonFile(id);
      const { raw, data } = await readJson(path.join(this.dir, rel), rel);
      const lesson = migrateLesson(data, rel);
      if (lesson.id !== id) throw new Error(_('{file}: l\'id interno "{id}" non corrisponde al nome del file.', { file: rel, id: lesson.id }));
      lessons.push(lesson);
      this.snapshot.set(rel, raw);
    }
    const { lessons: _order, ...rest } = course;
    return { course: rest, lessons: linkLessons(lessons) };
  }

  /**
   * Scrive solo i file cambiati e rimuove i file delle lezioni eliminate.
   * Restituisce { written, removed } con i percorsi relativi.
   */
  async save(project) {
    const files = projectFiles(project);
    const written = [];
    const removed = [];
    for (const [rel, content] of files) {
      if (this.snapshot.get(rel) === content) continue;
      await writeAtomic(path.join(this.dir, rel), content);
      this.snapshot.set(rel, content);
      written.push(rel);
    }
    for (const rel of [...this.snapshot.keys()]) {
      if (files.has(rel)) continue;
      await fs.rm(path.join(this.dir, rel), { force: true });
      this.snapshot.delete(rel);
      removed.push(rel);
    }
    return { written, removed };
  }
}

export async function loadProject(dir) {
  const store = new ProjectStore(dir);
  const project = await store.load();
  return { store, project };
}

/** Crea una nuova cartella di progetto con una lezione vuota. Rifiuta cartelle non vuote. */
export async function createProject(dir, { title, language = 'it' } = {}) {
  await fs.mkdir(dir, { recursive: true });
  const existing = await fs.readdir(dir);
  if (existing.filter((name) => !name.startsWith('.')).length) {
    throw new Error(_('La cartella "{dir}" non è vuota.', { dir }));
  }
  await fs.mkdir(path.join(dir, 'media'), { recursive: true });
  await fs.mkdir(path.join(dir, 'theme'), { recursive: true });
  const course = newCourse({ title, language });
  const lesson = newLesson({ title: 'Introduzione', language });
  const store = new ProjectStore(dir);
  const project = { course, lessons: [lesson] };
  await store.save(project);
  return { store, project };
}
