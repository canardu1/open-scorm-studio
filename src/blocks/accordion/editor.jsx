import { ItemsEditor } from '../shared/ItemsEditor.jsx';
import { _ } from '../../shared/ui-i18n.js';

export function AccordionEditor({ block, ctx }) {
  return (
    <ItemsEditor
      block={block}
      ctx={ctx}
      list="items"
      itemLabel={_('Sezione')}
      addLabel={_('Aggiungi sezione')}
      removeLabel={_('Rimuovi sezione')}
      fields={{ title: { name: 'title', placeholder: _('Titolo della sezione') }, body: { name: 'html', placeholder: _('Contenuto della sezione') } }}
    />
  );
}

export default {
  component: AccordionEditor,
  inline: ['items'],
  subtitle: (block) => {
    const n = (block.items || []).length;
    return n === 1 ? _('{n} sezione', { n }) : _('{n} sezioni', { n });
  }
};
