/**
 * Motore del player: stato del corso, completamento, punteggio e dialogo con l'LMS.
 * Non tocca il DOM, così si può testare in Node con l'LMS finto.
 *
 * course è il contenuto di course-data.js:
 *   { id, title, languages, defaultLanguage, languageSelection, scorm: {...},
 *     lessons: [{ id, title, minTimeSeconds, advance, blocks: [...] }] }
 */

import { matchLanguage } from '../shared/i18n.js';
import { encodeState, decodeState, emptyState, SUSPEND_LIMITS } from './state.js';

export class CourseRuntime {
  constructor({ course, registry, scorm }) {
    this.course = course;
    this.registry = registry;
    this.scorm = scorm;
    this.rules = course.scorm;
    this.state = emptyState();
    this.sessionActive = 0;
    this.pendingInteractions = [];
    this.warnings = [];
    this.listeners = new Set();
    this.needsLanguageChoice = false;

    this.blockIndex = new Map();
    for (const lesson of course.lessons) {
      for (const block of lesson.blocks) this.blockIndex.set(block.id, { block, lesson });
    }
  }

  // ---------------------------------------------------------------- avvio

  start() {
    this.scorm.initialize();
    this.state = decodeState(this.scorm.getSuspendData());
    this.resolveLanguage();
    if (!this.state.current || !this.lesson(this.state.current)) this.state.current = this.course.lessons[0]?.id || null;
    this.refreshDone();
    this.commit('start');
    return this;
  }

  resolveLanguage() {
    const { languages, defaultLanguage, languageSelection, previewLanguage } = this.course;
    if (previewLanguage && languages.includes(previewLanguage)) {
      this.state.lang = previewLanguage;
      return;
    }
    if (this.state.lang && languages.includes(this.state.lang)) return;
    const fromLms = matchLanguage(this.scorm.getLanguage(), languages);
    if (fromLms) this.state.lang = fromLms;
    else {
      this.state.lang = defaultLanguage;
      this.needsLanguageChoice = languages.length > 1 && languageSelection === 'ask';
    }
  }

  get language() {
    return this.state.lang || this.course.defaultLanguage;
  }

  /** Cambia lingua senza perdere i progressi: completamento, punteggio e tempo sono unici. */
  setLanguage(lang) {
    if (!this.course.languages.includes(lang)) return;
    this.state.lang = lang;
    this.needsLanguageChoice = false;
    this.changed();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  changed() {
    for (const fn of this.listeners) fn(this);
  }

  // ---------------------------------------------------------------- blocchi

  lesson(id) {
    return this.course.lessons.find((l) => l.id === id) || null;
  }

  definition(block) {
    return this.registry.get(block.type);
  }

  blockState(blockId) {
    return this.state.blocks[blockId] || {};
  }

  isBlockComplete(block) {
    const def = this.definition(block);
    return def ? Boolean(def.isComplete(block, this.blockState(block.id))) : true;
  }

  /**
   * Aggiorna lo stato di un blocco. Se un blocco valutato registra un nuovo
   * tentativo, l'interaction va all'LMS al commit successivo, che parte subito.
   */
  updateBlock(blockId, patch) {
    const entry = this.blockIndex.get(blockId);
    if (!entry) return;
    const before = this.blockState(blockId);
    const after = { ...before, ...patch };
    this.state.blocks[blockId] = after;
    const def = this.definition(entry.block);
    const newAttempt = def?.scored && (after.attempts || 0) > (before.attempts || 0);
    if (newAttempt) {
      const result = def.score(entry.block, after);
      if (result?.interaction) this.pendingInteractions.push(result.interaction);
      if (Array.isArray(result?.interactions)) this.pendingInteractions.push(...result.interactions);
    }
    this.refreshDone();
    this.changed();
    if (newAttempt) this.commit('answer');
  }

  markViewed(blockId) {
    if (this.blockState(blockId).viewed) return;
    this.updateBlock(blockId, { viewed: true });
  }

  // ---------------------------------------------------------------- lezioni

  lessonState(lessonId) {
    if (!this.state.lessons[lessonId]) this.state.lessons[lessonId] = { active: 0, done: false };
    return this.state.lessons[lessonId];
  }

  lessonProgress(lessonId) {
    const lesson = this.lesson(lessonId);
    const ls = this.lessonState(lessonId);
    const blocksTotal = lesson.blocks.length;
    const blocksDone = lesson.blocks.filter((b) => this.isBlockComplete(b)).length;
    const minTime = lesson.minTimeSeconds || 0;
    const timeOk = ls.active >= minTime;
    return {
      blocksTotal,
      blocksDone,
      blocksComplete: blocksDone === blocksTotal,
      activeSeconds: ls.active,
      minTimeSeconds: minTime,
      remainingSeconds: Math.max(0, Math.ceil(minTime - ls.active)),
      timeOk,
      complete: ls.done
    };
  }

  /** Una lezione completata resta completata, anche se in seguito cambia qualcosa. */
  refreshDone() {
    for (const lesson of this.course.lessons) {
      const ls = this.lessonState(lesson.id);
      if (ls.done) continue;
      const allBlocks = lesson.blocks.every((b) => this.isBlockComplete(b));
      if (allBlocks && ls.active >= (lesson.minTimeSeconds || 0)) ls.done = true;
    }
  }

  isLocked(lessonId) {
    const index = this.course.lessons.findIndex((l) => l.id === lessonId);
    if (index <= 0) return false;
    // Bloccata se una lezione precedente chiede di essere completata prima di andare avanti.
    return this.course.lessons.slice(0, index).some((l) => l.advance === 'after-complete' && !this.lessonState(l.id).done);
  }

  /** `force`: l'anteprima dell'editor mostra la lezione selezionata anche se per l'utente sarebbe bloccata. */
  setCurrentLesson(lessonId, { force = false } = {}) {
    if (!this.lesson(lessonId) || (!force && this.isLocked(lessonId))) return false;
    if (this.state.current === lessonId) return true;
    this.state.current = lessonId;
    this.commit('lesson-change');
    this.changed();
    return true;
  }

  /** Aggiunge tempo (in secondi) alla lezione corrente. Chiamato dal timer del player. */
  addTime({ open = 0, active = 0 }) {
    this.state.open += open;
    this.state.active += active;
    this.sessionActive += active;
    if (!this.state.current) return;
    const ls = this.lessonState(this.state.current);
    const wasDone = ls.done;
    ls.active += active;
    this.refreshDone();
    if (!wasDone && ls.done) {
      this.changed();
      this.commit('lesson-complete');
    }
  }

  // ---------------------------------------------------------------- corso

  /** Blocchi che contano per il punteggio, secondo le regole del corso. */
  scoredBlocks() {
    const out = [];
    for (const lesson of this.course.lessons) {
      for (const block of lesson.blocks) {
        const def = this.definition(block);
        if (!def?.scored) continue;
        if (typeof def.isScored === 'function' && !def.isScored(block)) continue;
        if (this.rules.scoreSource === 'final-test' && !def.finalTest) continue;
        out.push(block);
      }
    }
    return out;
  }

  status() {
    const scored = this.scoredBlocks();
    let score = null;
    let evaluationFinal = scored.length > 0;
    if (scored.length) {
      let total = 0;
      let weights = 0;
      for (const block of scored) {
        const def = this.definition(block);
        const state = this.blockState(block.id);
        const result = def.score(block, state);
        const weight = result ? result.weight : (block.weight ?? 1);
        total += (result ? result.fraction : 0) * weight;
        weights += weight;
        const final = def.isFinal ? def.isFinal(block, state) : def.isComplete(block, state);
        if (!final) evaluationFinal = false;
      }
      score = weights > 0 ? Math.round((100 * total) / weights) : null;
    }

    const allLessons = this.course.lessons.every((l) => this.lessonState(l.id).done);
    const finalTests = scored.filter((b) => this.definition(b).finalTest);
    const finalTestPassed = finalTests.length > 0 && finalTests.every((b) => this.definition(b).isPassed(b, this.blockState(b.id)));

    let completed;
    if (this.rules.completion === 'final-test') completed = finalTestPassed;
    else if (this.rules.completion === 'both') completed = allLessons && finalTestPassed;
    else completed = allLessons;

    // Il superamento si decide quando il corso è completato o quando tutte le domande hanno un esito definitivo.
    const decided = score !== null && (completed || evaluationFinal);
    const passed = decided ? score >= this.rules.passThreshold : null;
    const failed = passed === false;

    let lessonStatus12;
    if (failed) lessonStatus12 = this.rules.onFail === 'incomplete' ? 'incomplete' : 'failed';
    else if (completed) lessonStatus12 = passed ? 'passed' : 'completed';
    else lessonStatus12 = 'incomplete';

    let success = 'unknown';
    if (passed === true) success = 'passed';
    else if (failed && this.rules.onFail === 'failed') success = 'failed';

    return {
      completed,
      score,
      passed,
      lessonsDone: this.course.lessons.filter((l) => this.lessonState(l.id).done).length,
      lessonsTotal: this.course.lessons.length,
      lms: { lessonStatus12, completion: completed ? 'completed' : 'incomplete', success }
    };
  }

  // ---------------------------------------------------------------- LMS

  /** Scrive all'LMS solo ciò che le regole del corso stabiliscono. */
  commit(reason = 'timer') {
    if (!this.scorm.initialized) return false;
    const st = this.status();
    this.scorm.setStatus(st.lms);
    if (st.score !== null && (this.hasAnyAnswer() || st.completed)) this.scorm.setScore(st.score);
    for (const interaction of this.pendingInteractions.splice(0)) this.scorm.addInteraction(interaction);

    const limit = SUSPEND_LIMITS[this.scorm.version] || 4096;
    const encoded = encodeState(this.state, { limit, droppable: (id) => this.isDroppable(id) });
    if (!encoded.fits) this.warn(`Lo stato salvato supera il limite di ${limit} caratteri: alcuni dettagli non verranno ripresi.`);
    else if (encoded.level > 0) this.warn(`Stato salvato ridotto (livello ${encoded.level}) per restare nel limite di ${limit} caratteri.`);
    this.scorm.setSuspendData(encoded.data);
    if (this.state.current) this.scorm.setLocation(this.state.current);
    this.scorm.setSessionTime(this.sessionActive);
    this.lastCommit = { reason, status: st, suspendLength: encoded.data.length };
    return this.scorm.commit();
  }

  hasAnyAnswer() {
    return this.scoredBlocks().some((b) => (this.blockState(b.id).attempts || 0) > 0);
  }

  /** Lo stato di un blocco non valutato di una lezione già completata si può perdere. */
  isDroppable(blockId) {
    const entry = this.blockIndex.get(blockId);
    if (!entry) return true;
    if (this.definition(entry.block)?.scored) return false;
    return this.lessonState(entry.lesson.id).done;
  }

  warn(message) {
    if (!this.warnings.includes(message)) this.warnings.push(message);
  }

  /** Chiusura: ultimo commit, uscita "suspend" se il corso non è completato, poi Terminate. */
  finish() {
    if (!this.scorm.initialized) return;
    const st = this.status();
    this.scorm.setExit(!st.completed);
    this.commit('finish');
    this.scorm.terminate();
  }
}
