/**
 * Blocco Quiz: una domanda a risposta singola, multipla o vero/falso.
 * È un blocco valutato: restituisce punteggio e interaction per l'LMS.
 *
 * Stato nel player: { viewed, selected: [answerId], attempts, correct }
 */
import { _ } from '../../shared/ui-i18n.js';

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
    variant: {
      kind: 'enum',
      label: 'Tipo',
      values: ['single', 'multiple', 'truefalse'],
      options: { single: 'Risposta singola', multiple: 'Risposta multipla', truefalse: 'Vero/falso' },
      default: 'single'
    },
    question: { kind: 'richtext', translatable: true, required: true, default: '', label: 'Domanda' },
    answers: {
      kind: 'list',
      label: 'Risposte',
      item: {
        text: { kind: 'text', translatable: true, default: '', label: 'Risposta' },
        correct: { kind: 'boolean', default: false, label: 'Corretta' }
      },
      default: () => [{ text: '', correct: true }, { text: '', correct: false }]
    },
    feedbackCorrect: { kind: 'richtext', translatable: true, default: '', label: 'Feedback se corretta' },
    feedbackWrong: { kind: 'richtext', translatable: true, default: '', label: 'Feedback se errata' },
    /** 0 = tentativi illimitati */
    attempts: { kind: 'number', min: 0, max: 20, default: 0, label: 'Tentativi', hint: '0 = illimitati' },
    completeWhen: {
      kind: 'enum',
      label: 'Completato quando',
      values: ['answered', 'correct'],
      options: { answered: 'Risposto', correct: 'Risposto correttamente' },
      default: 'answered'
    },
    /** Peso nella media pesata del corso */
    weight: { kind: 'number', min: 0, max: 100, default: 1, label: 'Peso nel punteggio' },
    shuffle: { kind: 'boolean', default: false, label: 'Mescola le risposte' },
    layout: {
      kind: 'enum',
      label: 'Layout',
      values: ['grid', 'list', 'card'],
      options: { grid: 'Risposte a griglia', list: 'Risposte in elenco', card: 'Card evidenziata' },
      default: 'grid'
    }
  },

  /**
   * Mantiene coerente il blocco dopo una modifica nell'editor:
   * vero/falso ha sempre le due risposte fisse, la risposta singola una sola corretta.
   */
  normalize(block, { lang }) {
    if (block.variant === 'truefalse') {
      const ids = (block.answers || []).map((a) => a.id).join(',');
      if (ids !== 'true,false') {
        const wasFalse = (block.answers || []).some((a) => a.id === 'false' && a.correct);
        block.answers = TRUE_FALSE.map((a) => ({ id: a.id, text: { [lang]: a.text }, correct: a.id === 'false' ? wasFalse : !wasFalse }));
      }
    } else if (block.variant === 'single') {
      let seen = false;
      for (const answer of block.answers || []) {
        if (answer.correct && seen) answer.correct = false;
        if (answer.correct) seen = true;
      }
    }
    return block;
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
    if (answers.length < 2) errors.push(`answers: ${_('servono almeno due risposte')}`);
    if (correct === 0) errors.push(`answers: ${_('segna almeno una risposta corretta')}`);
    if (block.variant !== 'multiple' && correct > 1) errors.push(`answers: ${_('con risposta singola o vero/falso la risposta corretta è una sola')}`);
    if (block.variant === 'truefalse' && answers.length !== 2) errors.push(`answers: ${_('vero/falso ha esattamente due risposte')}`);
    if (answers.length > 26) errors.push(`answers: ${_('al massimo 26 risposte')}`);
    return errors;
  }
};
