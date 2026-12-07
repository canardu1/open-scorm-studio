/** Blocco Box evidenziato: nota, suggerimento o avvertenza. */
export default {
  type: 'callout',
  label: 'Box evidenziato',
  description: 'Nota o avvertenza',
  scored: false,
  props: {
    kind: {
      kind: 'enum',
      label: 'Tipo',
      values: ['note', 'tip', 'warning'],
      options: { note: 'Nota', tip: 'Suggerimento', warning: 'Avvertenza' },
      default: 'note'
    },
    title: { kind: 'text', translatable: true, default: '', label: 'Titolo' },
    html: { kind: 'richtext', translatable: true, required: true, default: '', label: 'Testo' }
  },
  isComplete(block, state) {
    return Boolean(state?.viewed);
  }
};
