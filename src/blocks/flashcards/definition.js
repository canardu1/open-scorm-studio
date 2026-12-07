/** Blocco Flashcard: carte con fronte e retro, si girano con un clic. */
import { sectionsComplete, requireAllProp } from '../sections.js';
import { _ } from '../../shared/ui-i18n.js';

export default {
  type: 'flashcards',
  label: 'Flashcard',
  description: 'Fronte e retro',
  scored: false,
  props: {
    cards: {
      kind: 'list',
      label: 'Carte',
      item: {
        front: { kind: 'text', translatable: true, required: true, default: '', label: 'Fronte' },
        back: { kind: 'richtext', translatable: true, default: '', label: 'Retro' }
      },
      default: () => [{ front: '' }, { front: '' }, { front: '' }]
    },
    requireAll: requireAllProp('Completato solo se si girano tutte le carte')
  },
  isComplete: sectionsComplete('cards'),
  validate(block) {
    return (block.cards || []).length ? [] : [`cards: ${_('aggiungi almeno una carta')}`];
  }
};
