import { ItemsEditor } from '../shared/ItemsEditor.jsx';

export function TabsEditor({ block, ctx }) {
  return (
    <ItemsEditor
      block={block}
      ctx={ctx}
      list="items"
      itemLabel="Scheda"
      addLabel="Aggiungi scheda"
      fields={{ title: { name: 'title', placeholder: 'Titolo della scheda' }, body: { name: 'html', placeholder: 'Contenuto della scheda' } }}
    />
  );
}

export default { component: TabsEditor, inline: ['items'], subtitle: (block) => `${(block.items || []).length} ${(block.items || []).length === 1 ? 'scheda' : 'schede'}` };
