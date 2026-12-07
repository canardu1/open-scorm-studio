/** Blocco Tab: contenuti a schede. */
import { sectionsComplete, requireAllProp } from '../sections.js';
import { _ } from '../../shared/ui-i18n.js';

export default {
  type: 'tabs',
  label: 'Tab',
  description: 'Contenuti a schede',
  scored: false,
  props: {
    items: {
      kind: 'list',
      label: 'Schede',
      item: {
        title: { kind: 'text', translatable: true, required: true, default: '', label: 'Titolo' },
        html: { kind: 'richtext', translatable: true, default: '', label: 'Contenuto' }
      },
      default: () => [{ title: '' }, { title: '' }]
    },
    requireAll: requireAllProp('Completato solo se si vedono tutte le schede')
  },
  isComplete: sectionsComplete('items'),
  validate(block) {
    return (block.items || []).length ? [] : [`items: ${_('aggiungi almeno una scheda')}`];
  }
};
