/**
 * Migrazioni dei file di progetto. Ogni volta che lo schema cambia:
 *   1. incrementa SCHEMA_VERSION in format.js;
 *   2. aggiungi qui una funzione che porta un file dalla versione N alla N+1;
 *   3. aggiungi un test con un file della versione precedente.
 * I file vengono migrati in memoria alla lettura e riscritti al primo salvataggio.
 */

import { SCHEMA_VERSION } from './format.js';
import { _ } from '../shared/ui-i18n.js';

/** migrations.course[N] porta course.json dalla versione N alla N+1. */
export const migrations = {
  course: {
    // 1 → 2: nessun cambiamento in course.json (la versione segue quella delle lezioni)
    1: (course) => course,
    2: (course) => course,
    // 3 → 4: nessun cambiamento in course.json
    3: (course) => course
  },
  lesson: {
    // 1 → 2: il Quiz ha la proprietà «layout» (fase 3)
    1: (lesson) => ({
      ...lesson,
      blocks: (lesson.blocks || []).map((block) => (block.type === 'quiz' && !block.layout ? { ...block, layout: 'grid' } : block))
    }),
    // 2 → 3: il Video ha i sottotitoli per lingua (fase 4)
    2: (lesson) => ({
      ...lesson,
      blocks: (lesson.blocks || []).map((block) => (block.type === 'video' && !block.captions ? { ...block, captions: {} } : block))
    }),
    // 3 → 4: «unlock» (sulla lezione da aprire) diventa «advance» (sulla lezione da completare).
    // Serve la lezione precedente: la conversione la fa linkLessons() dopo aver letto tutte le lezioni.
    3: (lesson) => lesson
  }
};

function migrate(kind, data, label) {
  const version = data?.schemaVersion;
  if (!Number.isInteger(version) || version < 1) {
    throw new Error(_('{file}: schemaVersion mancante o non valido.', { file: label }));
  }
  if (version > SCHEMA_VERSION) {
    throw new Error(_('{file}: creato con una versione più recente dell\'app (schema {version}, supportato fino a {max}). Aggiorna l\'app.', { file: label, version, max: SCHEMA_VERSION }));
  }
  let current = data;
  for (let v = version; v < SCHEMA_VERSION; v += 1) {
    const step = migrations[kind][v];
    if (!step) throw new Error(_('{file}: manca la migrazione dallo schema {version}.', { file: label, version: v }));
    current = { ...step(current), schemaVersion: v + 1 };
  }
  return current;
}

/**
 * Dopo la lettura di tutte le lezioni, nell'ordine del corso: una lezione «unlock: after-previous»
 * (schema 3) diventa «advance: after-complete» sulla lezione precedente. Sulla prima lezione non
 * aveva effetto e si perde. Le lezioni senza «unlock» non cambiano.
 */
export function linkLessons(lessons) {
  const locksPrevious = (i) => lessons[i + 1]?.unlock === 'after-previous';
  return lessons.map((lesson, i) => {
    if (!('unlock' in lesson)) return 'advance' in lesson ? lesson : { ...lesson, advance: 'free' };
    // «advance» prende il posto di «unlock», così i file cambiano il meno possibile.
    const advance = locksPrevious(i) ? 'after-complete' : 'free';
    return Object.fromEntries(Object.entries(lesson).map(([key, value]) => (key === 'unlock' ? ['advance', advance] : [key, value])));
  });
}

export function migrateCourse(data, label = 'course.json') {
  return migrate('course', data, label);
}

export function migrateLesson(data, label = 'lezione') {
  return migrate('lesson', data, label);
}
