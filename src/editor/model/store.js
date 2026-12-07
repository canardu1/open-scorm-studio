/**
 * Stato dell'editor con annulla/ripristina. Niente DOM: si testa in Node.
 *
 * Ogni modifica passa da `apply(fn, { coalesce })`. Le modifiche con la stessa
 * chiave `coalesce` ravvicinate nel tempo (per esempio la digitazione in un campo)
 * diventano un solo passo di annulla.
 */

const HISTORY_LIMIT = 300;
const COALESCE_MS = 1200;

export class EditorStore {
  constructor({ project, dir = null, now = () => Date.now() }) {
    this.now = now;
    this.listeners = new Set();
    this.past = [];
    this.future = [];
    this.lastCoalesce = null;
    this.version = 0;
    this.savedVersion = 0;
    this.state = {
      project,
      dir,
      lang: project.course.defaultLanguage,
      selection: { lessonId: project.lessons[0]?.id || null, blockId: null }
    };
  }

  get project() {
    return this.state.project;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn(this.state);
  }

  /** Modifiche dell'interfaccia che non vanno nella cronologia (selezione, lingua). */
  setUi(patch) {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  select(selection) {
    this.setUi({ selection: { ...this.state.selection, ...selection } });
  }

  /**
   * fn(project) restituisce il nuovo progetto, oppure { project, select }.
   * Restituisce l'eventuale valore extra di fn (es. l'id del blocco creato).
   */
  apply(fn, { coalesce } = {}) {
    const before = this.state.project;
    const result = fn(before);
    const next = result && result.project ? result.project : result;
    if (!next || next === before) return result;

    const at = this.now();
    const merge = coalesce && this.lastCoalesce && this.lastCoalesce.key === coalesce && at - this.lastCoalesce.at < COALESCE_MS;
    if (!merge) {
      this.past.push({ project: before, selection: this.state.selection });
      if (this.past.length > HISTORY_LIMIT) this.past.shift();
    }
    this.lastCoalesce = coalesce ? { key: coalesce, at } : null;
    this.future = [];
    this.version += 1;
    const selection = result && result.select ? { ...this.state.selection, ...result.select } : this.state.selection;
    this.state = { ...this.state, project: next, selection: this.validSelection(next, selection) };
    this.emit();
    return result;
  }

  validSelection(project, selection) {
    const lessonOk = project.lessons.some((l) => l.id === selection.lessonId);
    const lessonId = lessonOk ? selection.lessonId : project.lessons[0]?.id || null;
    const lesson = project.lessons.find((l) => l.id === lessonId);
    const blockOk = lesson && lesson.blocks.some((b) => b.id === selection.blockId);
    return { lessonId, blockId: blockOk ? selection.blockId : null };
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  undo() {
    const entry = this.past.pop();
    if (!entry) return false;
    this.future.push({ project: this.state.project, selection: this.state.selection });
    this.restore(entry);
    return true;
  }

  redo() {
    const entry = this.future.pop();
    if (!entry) return false;
    this.past.push({ project: this.state.project, selection: this.state.selection });
    this.restore(entry);
    return true;
  }

  restore(entry) {
    this.lastCoalesce = null;
    this.version += 1;
    this.state = { ...this.state, project: entry.project, selection: this.validSelection(entry.project, entry.selection) };
    this.emit();
  }

  get dirty() {
    return this.version !== this.savedVersion;
  }

  /** Da chiamare quando il salvataggio della versione indicata è riuscito. */
  markSaved(version) {
    this.savedVersion = version;
    this.emit();
  }
}
