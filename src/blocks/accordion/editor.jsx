import { ItemsEditor } from '../shared/ItemsEditor.jsx';

export function AccordionEditor({ block, ctx }) {
  return (
    <ItemsEditor
      block={block}
      ctx={ctx}
      list="items"
      itemLabel="Sezione"
      addLabel="Aggiungi sezione"
      fields={{ title: { name: 'title', placeholder: 'Titolo della sezione' }, body: { name: 'html', placeholder: 'Contenuto della sezione' } }}
    />
  );
}

export default { component: AccordionEditor, inline: ['items'], subtitle: (block) => `${(block.items || []).length} ${(block.items || []).length === 1 ? 'sezione' : 'sezioni'}` };
