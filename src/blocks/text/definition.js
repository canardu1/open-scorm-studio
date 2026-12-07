/** Blocco Testo: testo ricco con titoli, grassetto, elenchi e link. */
export default {
  type: 'text',
  label: 'Testo',
  description: 'Titoli e paragrafi',
  scored: false,
  props: {
    html: { kind: 'richtext', translatable: true, default: '' },
    layout: { kind: 'enum', values: ['standard', 'wide', 'highlight-title'], default: 'standard' }
  },
  isComplete(block, state) {
    return Boolean(state?.viewed);
  }
};
