import { ItemsEditor } from '../shared/ItemsEditor.jsx';

export function FlashcardsEditor({ block, ctx }) {
  return (
    <ItemsEditor
      block={block}
      ctx={ctx}
      list="cards"
      itemLabel="Carta"
      addLabel="Aggiungi carta"
      fields={{ title: { name: 'front', placeholder: 'Fronte' }, body: { name: 'back', placeholder: 'Retro' } }}
    />
  );
}

export default { component: FlashcardsEditor, inline: ['cards'], subtitle: (block) => `${(block.cards || []).length} ${(block.cards || []).length === 1 ? 'carta' : 'carte'}` };
