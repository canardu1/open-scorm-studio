import { ItemsEditor } from '../shared/ItemsEditor.jsx';
import { _ } from '../../shared/ui-i18n.js';

export function TabsEditor({ block, ctx }) {
  return (
    <ItemsEditor
      block={block}
      ctx={ctx}
      list="items"
      itemLabel={_('Scheda')}
      addLabel={_('Aggiungi scheda')}
      removeLabel={_('Rimuovi scheda')}
      fields={{ title: { name: 'title', placeholder: _('Titolo della scheda') }, body: { name: 'html', placeholder: _('Contenuto della scheda') } }}
    />
  );
}

export default {
  component: TabsEditor,
  inline: ['items'],
  subtitle: (block) => {
    const n = (block.items || []).length;
    return n === 1 ? _('{n} scheda', { n }) : _('{n} schede', { n });
  }
};
