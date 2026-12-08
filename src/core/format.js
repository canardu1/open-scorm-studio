/**
 * Formato del progetto: struttura di course.json e dei file di lezione, valori
 * predefiniti e validazione. Codice senza Node e senza DOM (usato anche dall'editor).
 *
 * Cartella del progetto:
 *   mio-corso.scormstudio/
 *     course.json          metadati, lingue, tema, regole SCORM, ordine delle lezioni
 *     lessons/<id>.json    una lezione per file
 *     media/               immagini, video, audio, sottotitoli
 *     theme/custom.css     CSS personalizzato (opzionale)
 */

import { createBlock, validateBlock } from '../blocks/schema.js';
import { missingLanguages, isLocalized } from '../shared/i18n.js';
import { _ } from '../shared/ui-i18n.js';

export const SCHEMA_VERSION = 4;
export const PROJECT_EXTENSION = '.scormstudio';
export const ADVANCE_RULES = ['free', 'after-complete'];
export const LESSON_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const LANGUAGE_PATTERN = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;

export const SCORM_DEFAULTS = {
  version: '2004',
  /** all-lessons | final-test | both */
  completion: 'all-lessons',
  /** weighted (media pesata dei blocchi valutati) | final-test */
  scoreSource: 'weighted',
  /** percentuale 0-100 */
  passThreshold: 70,
  /** cosa inviare se non superato: failed | incomplete */
  onFail: 'failed',
  /** minuti senza interazioni dopo cui il tempo attivo si ferma */
  idleMinutes: 5,
  /** ogni quanti secondi il player scrive all'LMS */
  commitSeconds: 30
};

export function slugify(text) {
  const slug = String(text || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  return slug || 'lezione';
}

/** Id di lezione leggibile e unico: diventa anche il nome del file. */
export function uniqueLessonId(title, existingIds) {
  const base = slugify(title);
  const taken = new Set(existingIds);
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const candidate = `${base}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

export function lessonFile(lessonId) {
  return `lessons/${lessonId}.json`;
}

export function newCourse({ title = 'Nuovo corso', language = 'it', id } = {}) {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: id || `corso-${Math.random().toString(36).slice(2, 10)}`,
    title: { [language]: title },
    description: { [language]: '' },
    languages: [language],
    defaultLanguage: language,
    /** ask: mostra il selettore se l'LMS non indica una lingua del corso; default: usa la lingua predefinita */
    languageSelection: 'ask',
    theme: { preset: 'dark' },
    scorm: { ...SCORM_DEFAULTS }
  };
}

export function newLesson({ title = 'Nuova lezione', language = 'it', existingIds = [] } = {}) {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: uniqueLessonId(title, existingIds),
    title: { [language]: title },
    minTimeSeconds: 0,
    /** Per andare avanti: free (subito) | after-complete (dopo aver completato questa lezione) */
    advance: 'free',
    blocks: []
  };
}

export function newBlock(registry, type, { language = 'it' } = {}) {
  const def = registry.get(type);
  if (!def) throw new Error(`Tipo di blocco sconosciuto: ${type}`);
  return createBlock(def, { lang: language });
}

/** Regole SCORM complete, con i valori predefiniti per i campi mancanti. */
export function scormSettings(course) {
  return { ...SCORM_DEFAULTS, ...(course?.scorm || {}) };
}

/**
 * Controlla un progetto in memoria: { course, lessons: [lezione, ...] }.
 * Restituisce un elenco di errori leggibili; vuoto se il progetto è esportabile.
 */
export function validateProject(project, registry) {
  const errors = [];
  const { course, lessons } = project || {};
  if (!course) return [_('course.json mancante')];
  const languages = Array.isArray(course.languages) ? course.languages : [];
  const defaultLanguage = course.defaultLanguage;

  if (!languages.length) errors.push(_('Corso: indica almeno una lingua.'));
  for (const lang of languages) if (!LANGUAGE_PATTERN.test(lang)) errors.push(_('Corso: codice lingua non valido "{lang}".', { lang }));
  if (!languages.includes(defaultLanguage)) errors.push(_('Corso: la lingua predefinita deve essere tra le lingue del corso.'));
  if (!isLocalized(course.title) || missingLanguages(course.title, [defaultLanguage]).length) {
    errors.push(_('Corso: manca il titolo nella lingua predefinita.'));
  }

  const scorm = scormSettings(course);
  if (!['1.2', '2004'].includes(scorm.version)) errors.push(_('SCORM: versione non supportata.'));
  if (!['all-lessons', 'final-test', 'both'].includes(scorm.completion)) errors.push(_('SCORM: regola di completamento non valida.'));
  if (!['weighted', 'final-test'].includes(scorm.scoreSource)) errors.push(_('SCORM: origine del punteggio non valida.'));
  if (!(scorm.passThreshold >= 0 && scorm.passThreshold <= 100)) errors.push(_('SCORM: la soglia deve essere tra 0 e 100.'));
  if (!['failed', 'incomplete'].includes(scorm.onFail)) errors.push(_('SCORM: valore di mancato superamento non valido.'));
  if (!(scorm.idleMinutes >= 1)) errors.push(_('SCORM: il tempo di inattività deve essere di almeno 1 minuto.'));

  if (!Array.isArray(lessons) || !lessons.length) errors.push(_('Aggiungi almeno una lezione.'));
  const lessonIds = new Set();
  const blockIds = new Set();
  (lessons || []).forEach((lesson, index) => {
    const label = _('Lezione {n}', { n: index + 1 });
    if (!LESSON_ID_PATTERN.test(lesson.id || '')) errors.push(_('{where}: id non valido "{id}".', { where: label, id: lesson.id }));
    if (lessonIds.has(lesson.id)) errors.push(_('{where}: id duplicato "{id}".', { where: label, id: lesson.id }));
    lessonIds.add(lesson.id);
    if (missingLanguages(lesson.title, [defaultLanguage]).length) errors.push(_('{where}: manca il titolo.', { where: label }));
    if (!(lesson.minTimeSeconds >= 0)) errors.push(_('{where}: tempo minimo non valido.', { where: label }));
    if (!ADVANCE_RULES.includes(lesson.advance)) errors.push(_('{where}: regola per andare avanti non valida.', { where: label }));
    (lesson.blocks || []).forEach((block, blockIndex) => {
      const blabel = _('Lezione {n}, blocco {b}', { n: index + 1, b: blockIndex + 1 });
      const def = registry.get(block.type);
      if (!def) {
        errors.push(_('{where}: tipo sconosciuto "{type}".', { where: blabel, type: block.type }));
        return;
      }
      if (!block.id) errors.push(_('{where}: id mancante.', { where: blabel }));
      else if (blockIds.has(block.id)) errors.push(_('{where}: id duplicato "{id}".', { where: blabel, id: block.id }));
      blockIds.add(block.id);
      for (const message of validateBlock(def, block, { languages, defaultLanguage })) {
        errors.push(`${blabel} (${_(def.label)}): ${message}`);
      }
    });
  });

  const hasFinalTest = (lessons || []).some((l) => (l.blocks || []).some((b) => registry.get(b.type)?.finalTest));
  if (!hasFinalTest && (scorm.completion !== 'all-lessons' || scorm.scoreSource === 'final-test')) {
    errors.push(_('SCORM: le regole usano la verifica finale, ma il corso non ne contiene una.'));
  }
  return errors;
}
