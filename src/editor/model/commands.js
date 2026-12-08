/**
 * Operazioni sul progetto in memoria. Ogni funzione riceve un progetto e ne
 * restituisce uno nuovo, senza modificare l'originale (gli oggetti non toccati
 * restano condivisi): così la pila di annulla/ripristina conserva semplici riferimenti.
 *
 * project = { course, lessons: [lesson, ...] }
 */

import { blockDefinitions } from '../../blocks/definitions.js';
import { createBlock, generateId, createItem } from '../../blocks/schema.js';
import { newLesson } from '../../core/format.js';
import { _ } from '../../shared/ui-i18n.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

function lessonIndex(project, lessonId) {
  const index = project.lessons.findIndex((l) => l.id === lessonId);
  if (index < 0) throw new Error(`Lezione non trovata: ${lessonId}`);
  return index;
}

function withLesson(project, lessonId, fn) {
  const index = lessonIndex(project, lessonId);
  const lessons = project.lessons.slice();
  lessons[index] = fn(lessons[index]);
  return { ...project, lessons };
}

function withBlocks(project, lessonId, fn) {
  return withLesson(project, lessonId, (lesson) => ({ ...lesson, blocks: fn(lesson.blocks.slice()) }));
}

function move(list, from, to) {
  const copy = list.slice();
  const [item] = copy.splice(from, 1);
  copy.splice(Math.max(0, Math.min(to, copy.length)), 0, item);
  return copy;
}

/** Imposta un valore dentro un oggetto seguendo un percorso, es. ["answers", 2, "text", "it"]. */
function setPath(target, path, value) {
  let node = target;
  for (let i = 0; i < path.length - 1; i += 1) {
    const key = path[i];
    if (node[key] == null || typeof node[key] !== 'object') node[key] = typeof path[i + 1] === 'number' ? [] : {};
    node = node[key];
  }
  node[path[path.length - 1]] = value;
}

export function findBlock(project, blockId) {
  for (const lesson of project.lessons) {
    const index = lesson.blocks.findIndex((b) => b.id === blockId);
    if (index >= 0) return { lesson, block: lesson.blocks[index], index };
  }
  return null;
}

function allBlockIds(project) {
  return new Set(project.lessons.flatMap((l) => l.blocks.map((b) => b.id)));
}

function uniqueBlockId(project) {
  const taken = allBlockIds(project);
  let id;
  do id = generateId('b'); while (taken.has(id));
  return id;
}

// ------------------------------------------------------------------ lezioni

export function addLesson(project, { title = _('Nuova lezione'), language, index } = {}) {
  const lang = language || project.course.defaultLanguage;
  const lesson = newLesson({ title, language: lang, existingIds: project.lessons.map((l) => l.id) });
  const lessons = project.lessons.slice();
  const at = index ?? lessons.length;
  // Una lezione nuova segue la regola di quella prima: in un corso in sequenza resta in sequenza.
  if (at > 0 && lessons[at - 1]) lesson.advance = lessons[at - 1].advance || 'free';
  lessons.splice(at, 0, lesson);
  return { project: { ...project, lessons }, lessonId: lesson.id };
}

/** «Lezioni in sequenza»: la stessa regola per andare avanti su tutte le lezioni. */
export function setAllAdvance(project, advance) {
  return { ...project, lessons: project.lessons.map((l) => (l.advance === advance ? l : { ...l, advance })) };
}

export function removeLesson(project, lessonId) {
  lessonIndex(project, lessonId);
  return { ...project, lessons: project.lessons.filter((l) => l.id !== lessonId) };
}

export function moveLesson(project, lessonId, toIndex) {
  return { ...project, lessons: move(project.lessons, lessonIndex(project, lessonId), toIndex) };
}

export function setLessonField(project, lessonId, field, value, lang) {
  return withLesson(project, lessonId, (lesson) => {
    if (lang) return { ...lesson, [field]: { ...(lesson[field] || {}), [lang]: value } };
    return { ...lesson, [field]: value };
  });
}

// ------------------------------------------------------------------ blocchi

export function addBlock(project, lessonId, type, { index, language } = {}) {
  const def = blockDefinitions.get(type);
  if (!def) throw new Error(`Tipo di blocco sconosciuto: ${type}`);
  const lang = language || project.course.defaultLanguage;
  const block = createBlock(def, { lang, id: uniqueBlockId(project) });
  if (def.normalize) def.normalize(block, { lang });
  const next = withBlocks(project, lessonId, (blocks) => {
    blocks.splice(index ?? blocks.length, 0, block);
    return blocks;
  });
  return { project: next, blockId: block.id };
}

export function removeBlock(project, blockId) {
  const found = findBlock(project, blockId);
  if (!found) return project;
  return withBlocks(project, found.lesson.id, (blocks) => blocks.filter((b) => b.id !== blockId));
}

/** Sposta un blocco nella stessa lezione o in un'altra, alla posizione indicata. */
export function moveBlock(project, blockId, toLessonId, toIndex) {
  const found = findBlock(project, blockId);
  if (!found) return project;
  if (found.lesson.id === toLessonId) {
    // toIndex è la posizione "tra i blocchi" prima dello spostamento
    const target = toIndex > found.index ? toIndex - 1 : toIndex;
    if (target === found.index) return project;
    return withBlocks(project, toLessonId, (blocks) => move(blocks, found.index, target));
  }
  const without = withBlocks(project, found.lesson.id, (blocks) => blocks.filter((b) => b.id !== blockId));
  return withBlocks(without, toLessonId, (blocks) => {
    blocks.splice(toIndex ?? blocks.length, 0, found.block);
    return blocks;
  });
}

/** Copia un blocco con un nuovo id; senza lezione di destinazione lo mette subito dopo l'originale. */
export function duplicateBlock(project, blockId, { toLessonId, toIndex } = {}) {
  const found = findBlock(project, blockId);
  if (!found) return { project, blockId: null };
  const copy = clone(found.block);
  copy.id = uniqueBlockId(project);
  const lessonId = toLessonId || found.lesson.id;
  const index = toIndex ?? (toLessonId && toLessonId !== found.lesson.id ? undefined : found.index + 1);
  const next = withBlocks(project, lessonId, (blocks) => {
    blocks.splice(index ?? blocks.length, 0, copy);
    return blocks;
  });
  return { project: next, blockId: copy.id };
}

/**
 * Modifica una proprietà del blocco. `path` parte dal blocco, es. ["question"] o
 * ["answers", 1, "correct"]; con `lang` il valore va nella lingua indicata.
 */
export function setBlockValue(project, blockId, path, value, { lang } = {}) {
  const found = findBlock(project, blockId);
  if (!found) return project;
  const block = clone(found.block);
  setPath(block, lang ? path.concat(lang) : path, value);
  const def = blockDefinitions.get(block.type);
  if (def?.normalize) def.normalize(block, { lang: lang || project.course.defaultLanguage });
  return withBlocks(project, found.lesson.id, (blocks) => {
    blocks[found.index] = block;
    return blocks;
  });
}

/** Specifica di una lista, anche annidata: ['questions', 2, 'answers']. */
function listSpec(def, path) {
  let props = def.props;
  let spec = null;
  for (const segment of path) {
    if (typeof segment === 'number') continue;
    spec = props?.[segment];
    props = spec?.item;
  }
  return spec?.kind === 'list' ? spec : null;
}

function getPath(target, path) {
  return path.reduce((value, key) => (value == null ? value : value[key]), target);
}

/** Modifica una lista del blocco (anche annidata) e rinormalizza il blocco. */
function withList(project, blockId, listPath, fn) {
  const found = findBlock(project, blockId);
  if (!found) return project;
  const path = Array.isArray(listPath) ? listPath : [listPath];
  const def = blockDefinitions.get(found.block.type);
  const spec = listSpec(def, path);
  if (!spec) return project;
  const block = clone(found.block);
  setPath(block, path, fn((getPath(block, path) || []).slice(), spec));
  if (def?.normalize) def.normalize(block, { lang: project.course.defaultLanguage });
  return withBlocks(project, found.lesson.id, (blocks) => {
    blocks[found.index] = block;
    return blocks;
  });
}

export function addListItem(project, blockId, listPath, { lang, seed } = {}) {
  return withList(project, blockId, listPath, (list, spec) => list.concat(createItem(spec, lang || project.course.defaultLanguage, seed)));
}

/** Aggiunge più elementi in un solo passo (es. domande importate da CSV). */
export function appendListItems(project, blockId, listPath, seeds, { lang } = {}) {
  return withList(project, blockId, listPath, (list, spec) => list.concat(seeds.map((seed) => createItem(spec, lang || project.course.defaultLanguage, seed))));
}

export function removeListItem(project, blockId, listPath, itemIndex) {
  return withList(project, blockId, listPath, (list) => list.filter((_item, i) => i !== itemIndex));
}

export function moveListItem(project, blockId, listPath, from, to) {
  return withList(project, blockId, listPath, (list) => {
    if (from < 0 || from >= list.length || to < 0 || to >= list.length) return list;
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    return list;
  });
}

// ------------------------------------------------------------------ corso

export function setCourseField(project, path, value, { lang } = {}) {
  const course = clone(project.course);
  setPath(course, lang ? path.concat(lang) : path, value);
  return { ...project, course };
}

export function addLanguage(project, code) {
  const lang = String(code || '').trim().toLowerCase();
  if (!lang || project.course.languages.includes(lang)) return project;
  return { ...project, course: { ...project.course, languages: project.course.languages.concat(lang) } };
}

/** Rimuove una lingua dall'elenco; i testi restano nei file finché non si salva un corso che la reintroduce. */
export function removeLanguage(project, code) {
  const { languages, defaultLanguage } = project.course;
  if (code === defaultLanguage || languages.length <= 1) return project;
  return { ...project, course: { ...project.course, languages: languages.filter((l) => l !== code) } };
}

// ------------------------------------------------------------------ traduzioni

/** Scrive un testo tradotto. path viene da translationEntries: ['course', campo] | ['lesson', id, campo] | ['block', id, ...]. */
export function setTranslation(project, path, lang, value) {
  const [kind, ...rest] = path;
  if (kind === 'course') return setCourseField(project, rest, value, { lang });
  if (kind === 'lesson') return setLessonField(project, rest[0], rest[1], value, lang);
  if (kind === 'block') return setBlockValue(project, rest[0], rest.slice(1), value, { lang });
  return project;
}

/** Applica in un solo passo le traduzioni importate da CSV: [{ key, lang, value }]. */
export function applyTranslations(project, updates, entries) {
  const paths = new Map(entries.map((e) => [e.key, e.path]));
  let next = project;
  for (const { key, lang, value } of updates) {
    const path = paths.get(key);
    if (path) next = setTranslation(next, path, lang, value);
  }
  return next;
}
