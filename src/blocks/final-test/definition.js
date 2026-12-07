/**
 * Blocco Verifica finale: archivio di domande, quante estrarne, soglia, tentativi,
 * ripetizione delle sole domande sbagliate.
 *
 * Stato nel player:
 *   { viewed,
 *     set:      [questionId]          domande estratte per la verifica (restano tra un tentativo e l'altro)
 *     draw:     [questionId]          domande del tentativo in corso (tutte, oppure solo le sbagliate)
 *     selected: { questionId: [answerId] }  risposte del tentativo in corso
 *     results:  { questionId: 0|1 }   esito di ogni domanda di set
 *     attempts, fraction }
 */
import quiz, { isCorrectSelection, correctIds } from '../quiz/definition.js';
import { _ } from '../../shared/ui-i18n.js';

const QUESTION_VARIANT = quiz.props.variant;

export function passedFraction(block, fraction) {
  return Math.round((fraction || 0) * 100) >= (block.passThreshold ?? 70);
}

export function attemptsLeft(block, state) {
  if (!block.attempts) return Infinity;
  return Math.max(0, block.attempts - (state?.attempts || 0));
}

/** Estrae le domande di una nuova verifica. random() in [0, 1). */
export function drawQuestions(block, random = Math.random) {
  const ids = (block.questions || []).map((q) => q.id);
  const count = block.drawCount > 0 ? Math.min(block.drawCount, ids.length) : ids.length;
  if (count === ids.length && !block.shuffleQuestions) return ids;
  const pool = ids.slice();
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

/**
 * Stato all'inizio di un tentativo. Con «ripeti solo le sbagliate» dopo il primo tentativo
 * si ripropongono solo le domande di set ancora sbagliate.
 */
export function startAttempt(block, state, random = Math.random) {
  const retry = (state?.attempts || 0) > 0;
  if (retry && block.retryWrongOnly && Array.isArray(state.set) && state.set.length) {
    const draw = state.set.filter((id) => !state.results?.[id]);
    return { draw, selected: {} };
  }
  const set = drawQuestions(block, random);
  return { set, draw: set.slice(), selected: {}, ...(retry ? { results: {} } : {}) };
}

/** Corregge il tentativo in corso. Restituisce la patch di stato. */
export function submitAttempt(block, state) {
  const byId = new Map((block.questions || []).map((q) => [q.id, q]));
  const results = block.retryWrongOnly ? { ...(state.results || {}) } : {};
  for (const id of state.draw || []) {
    const question = byId.get(id);
    results[id] = question && isCorrectSelection(question, state.selected?.[id]) ? 1 : 0;
  }
  const set = (state.set || []).filter((id) => byId.has(id));
  const right = set.filter((id) => results[id]).length;
  return { results, attempts: (state.attempts || 0) + 1, fraction: set.length ? right / set.length : 0 };
}

export default {
  type: 'final-test',
  label: 'Verifica finale',
  description: 'Con soglia di superamento',
  scored: true,
  finalTest: true,
  props: {
    intro: { kind: 'richtext', translatable: true, default: '', label: 'Introduzione' },
    questions: {
      kind: 'list',
      label: 'Domande',
      item: {
        variant: { ...QUESTION_VARIANT },
        question: { kind: 'richtext', translatable: true, required: true, default: '', label: 'Domanda' },
        answers: quiz.props.answers
      },
      default: () => [{}]
    },
    drawCount: { kind: 'number', min: 0, max: 500, default: 0, label: 'Domande da estrarre', hint: '0 = tutte' },
    shuffleQuestions: { kind: 'boolean', default: true, label: 'Ordine casuale delle domande' },
    passThreshold: { kind: 'number', min: 0, max: 100, default: 70, label: 'Soglia di superamento (%)' },
    attempts: { kind: 'number', min: 0, max: 20, default: 0, label: 'Tentativi', hint: '0 = illimitati' },
    retryWrongOnly: { kind: 'boolean', default: false, label: 'Nei tentativi successivi ripeti solo le sbagliate' },
    showCorrect: { kind: 'boolean', default: false, label: 'A fine verifica mostra le risposte corrette' },
    weight: { kind: 'number', min: 0, max: 100, default: 1, label: 'Peso nel punteggio' }
  },

  normalize(block, options) {
    for (const question of block.questions || []) quiz.normalize(question, options);
    return block;
  },

  isPassed(block, state) {
    return (state?.attempts || 0) > 0 && passedFraction(block, state.fraction);
  },

  /** Esito definitivo: superata, oppure tentativi esauriti. */
  isFinal(block, state) {
    return this.isPassed(block, state) || ((state?.attempts || 0) > 0 && attemptsLeft(block, state) === 0);
  },

  /** Come per il Quiz, la lezione si completa anche a tentativi esauriti: nessuno resta bloccato. */
  isComplete(block, state) {
    return this.isFinal(block, state);
  },

  score(block, state) {
    if (!state?.attempts) return null;
    const byId = new Map((block.questions || []).map((q) => [q.id, q]));
    const interactions = (state.draw || []).filter((id) => byId.has(id)).map((id) => {
      const question = byId.get(id);
      const correct = Boolean(state.results?.[id]);
      return {
        id: `${block.id}.${id}`,
        type: question.variant === 'truefalse' ? 'true-false' : 'choice',
        description: '',
        answers: (question.answers || []).map((a) => a.id),
        response: state.selected?.[id] || [],
        correctResponse: correctIds(question),
        result: correct ? 'correct' : 'incorrect',
        weight: 1
      };
    });
    return { fraction: state.fraction || 0, weight: block.weight ?? 1, interactions };
  },

  validate(block) {
    const errors = [];
    const questions = block.questions || [];
    if (!questions.length) errors.push(`questions: ${_('aggiungi almeno una domanda')}`);
    if (block.drawCount > questions.length) errors.push(`drawCount: ${questions.length === 1 ? _('c\'è solo {n} domanda', { n: 1 }) : _('ci sono solo {n} domande', { n: questions.length })}`);
    questions.forEach((question, index) => {
      for (const message of quiz.validate(question)) errors.push(`questions.${index}.${message}`);
    });
    return errors;
  }
};
