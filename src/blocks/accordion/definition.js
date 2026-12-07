/** Blocco Accordion: sezioni con titolo e testo ricco, si aprono una alla volta. */
import { sectionsComplete, requireAllProp } from '../sections.js';
import { _ } from '../../shared/ui-i18n.js';

export default {
  type: 'accordion',
  label: 'Accordion',
  description: 'Sezioni espandibili',
  scored: false,
  props: {
    items: {
      kind: 'list',
      label: 'Sezioni',
      item: {
        title: { kind: 'text', translatable: true, required: true, default: '', label: 'Titolo' },
        html: { kind: 'richtext', translatable: true, default: '', label: 'Contenuto' }
      },
      default: () => [{ title: '' }, { title: '' }]
    },
    requireAll: requireAllProp('Completato solo se si aprono tutte le sezioni')
  },
  isComplete: sectionsComplete('items'),
  validate(block) {
    return (block.items || []).length ? [] : [`items: ${_('aggiungi almeno una sezione')}`];
  }
};
