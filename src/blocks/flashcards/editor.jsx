import { ItemsEditor } from '../shared/ItemsEditor.jsx';
import { _ } from '../../shared/ui-i18n.js';

export function FlashcardsEditor({ block, ctx }) {
  return (
    <ItemsEditor
      block={block}
      ctx={ctx}
      list="cards"
      itemLabel={_('Carta')}
      addLabel={_('Aggiungi carta')}
      removeLabel={_('Rimuovi carta')}
      fields={{ title: { name: 'front', placeholder: _('Fronte') }, body: { name: 'back', placeholder: _('Retro') } }}
    />
  );
}

export default {
  component: FlashcardsEditor,
  inline: ['cards'],
  subtitle: (block) => {
    const n = (block.cards || []).length;
    return n === 1 ? _('{n} carta', { n }) : _('{n} carte', { n });
  }
};
