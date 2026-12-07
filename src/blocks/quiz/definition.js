/**
 * Blocco Quiz: una domanda a risposta singola, multipla o vero/falso.
 * È un blocco valutato: restituisce punteggio e interaction per l'LMS.
 *
 * Stato nel player: { viewed, selected: [answerId], attempts, correct }
 */

const TRUE_FALSE = [
  { id: 'true', text: 'Vero', correct: true },
  { id: 'false', text: 'Falso', correct: false }
];

export function correctIds(block) {
  return (block.answers || []).filter((a) => a.correct).map((a) => a.id);
}

/** Confronta la selezione con le risposte corrette (ordine irrilevante). */
export function isCorrectSelection(block, selected) {
  const expected = correctIds(block).slice().sort();
  const given = [...new Set(selected || [])].sort();
  return expected.length === given.length && expected.every((id, i) => id === given[i]);
}

export function attemptsLeft(block, state) {
  if (!block.attempts) return Infinity;
  return Math.max(0, block.attempts - (state?.attempts || 0));
}

export default {
  type: 'quiz',
  label: 'Quiz',
  description: 'Singola, multipla, V/F',
  scored: true,
  props: {
    variant: { kind: 'enum', values: ['single', 'multiple', 'truefalse'], default: 'single' },
    question: { kind: 'richtext', translatable: true, required: true, default: '' },
    answers: {
      kind: 'list',
      item: {
        text: { kind: 'text', translatable: true, default: '' },
        correct: { kind: 'boolean', default: false }
      },
      default: () => [{ text: '', correct: true }, { text: '', correct: false }]
    },
    feedbackCorrect: { kind: 'richtext', translatable: true, default: '' },
    feedbackWrong: { kind: 'richtext', translatable: true, default: '' },
    /** 0 = tentativi illimitati */
    attempts: { kind: 'number', min: 0, max: 20, default: 0 },
    completeWhen: { kind: 'enum', values: ['answered', 'correct'], default: 'answered' },
    /** Peso nella media pesata del corso */
    weight: { kind: 'number', min: 0, max: 100, default: 1 },
    shuffle: { kind: 'boolean', default: false }
  },

  /** Risposte predefinite per la variante vero/falso, usate dall'editor quando si cambia variante. */
  trueFalseAnswers: TRUE_FALSE,

  /**
   * Con completeWhen = "correct" il blocco si completa anche quando i tentativi
   * finiscono: altrimenti chi sbaglia resterebbe bloccato nel corso per sempre.
   */
  isComplete(block, state) {
    if (!state?.attempts) return false;
    if (block.completeWhen === 'answered') return true;
    return Boolean(state.correct) || attemptsLeft(block, state) === 0;
  },

  /** Esito definitivo: non si può più cambiare (corretto o tentativi esauriti). */
  isFinal(block, state) {
    return Boolean(state?.correct) || (state?.attempts > 0 && attemptsLeft(block, state) === 0);
  },

  score(block, state) {
    if (!state?.attempts) return null;
    return {
      fraction: state.correct ? 1 : 0,
      weight: block.weight ?? 1,
      interaction: {
        id: block.id,
        type: block.variant === 'truefalse' ? 'true-false' : 'choice',
        description: block.label || '',
        answers: (block.answers || []).map((a) => a.id),
        response: state.selected || [],
        correctResponse: correctIds(block),
        result: state.correct ? 'correct' : 'incorrect',
        weight: block.weight ?? 1
      }
    };
  },

  validate(block) {
    const errors = [];
    const answers = block.answers || [];
    const correct = answers.filter((a) => a.correct).length;
    if (answers.length < 2) errors.push('answers: servono almeno due risposte');
    if (correct === 0) errors.push('answers: segna almeno una risposta corretta');
    if (block.variant !== 'multiple' && correct > 1) errors.push('answers: con risposta singola o vero/falso la risposta corretta è una sola');
    if (block.variant === 'truefalse' && answers.length !== 2) errors.push('answers: vero/falso ha esattamente due risposte');
    if (answers.length > 26) errors.push('answers: al massimo 26 risposte');
    return errors;
  }
};
