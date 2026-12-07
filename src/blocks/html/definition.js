/**
 * Blocco HTML libero: codice HTML, CSS e JS in un iframe isolato (sandbox senza accesso al corso).
 * Il codice parla al corso con una piccola API: OSS.complete() e OSS.score(frazione 0..1).
 * Stato nel player: { viewed, completed, fraction, attempts }
 */
export default {
  type: 'html',
  label: 'HTML libero',
  description: 'Codice isolato',
  scored: true,
  props: {
    html: { kind: 'code', language: 'html', default: '', label: 'HTML' },
    css: { kind: 'code', language: 'css', default: '', label: 'CSS' },
    js: { kind: 'code', language: 'js', default: '', label: 'JavaScript' },
    height: { kind: 'number', min: 80, max: 2000, default: 360, label: 'Altezza (px)' },
    completeWhen: {
      kind: 'enum',
      label: 'Completato quando',
      values: ['viewed', 'api'],
      options: { viewed: 'Visualizzato', api: 'Lo segnala il codice (OSS.complete)' },
      default: 'viewed'
    },
    graded: { kind: 'boolean', default: false, label: 'Conta nel punteggio (OSS.score)' },
    weight: { kind: 'number', min: 0, max: 100, default: 1, label: 'Peso nel punteggio' }
  },
  /** Solo i blocchi con «conta nel punteggio» partecipano al punteggio del corso. */
  isScored(block) {
    return Boolean(block.graded);
  },
  isComplete(block, state) {
    if (block.completeWhen === 'api') return Boolean(state?.completed);
    return Boolean(state?.viewed);
  },
  isFinal(block, state) {
    return (state?.attempts || 0) > 0;
  },
  score(block, state) {
    if (!block.graded || !state?.attempts || typeof state.fraction !== 'number') return null;
    const fraction = Math.max(0, Math.min(1, state.fraction));
    return {
      fraction,
      weight: block.weight ?? 1,
      interaction: {
        id: block.id,
        type: 'numeric',
        description: block.label || '',
        answers: [],
        response: [String(Math.round(fraction * 100))],
        correctResponse: [],
        result: fraction >= 1 ? 'correct' : fraction > 0 ? 'neutral' : 'incorrect',
        weight: block.weight ?? 1
      }
    };
  }
};
