/** Blocco Testo: testo ricco con titoli, grassetto, elenchi e link. */
export default {
  type: 'text',
  label: 'Testo',
  description: 'Titoli e paragrafi',
  scored: false,
  props: {
    html: { kind: 'richtext', translatable: true, default: '', label: 'Testo' },
    layout: {
      kind: 'enum',
      label: 'Layout',
      values: ['standard', 'wide', 'highlight-title'],
      options: { standard: 'Standard', wide: 'Largo', 'highlight-title': 'Titolo evidenziato' },
      default: 'standard'
    }
  },
  isComplete(block, state) {
    return Boolean(state?.viewed);
  }
};
