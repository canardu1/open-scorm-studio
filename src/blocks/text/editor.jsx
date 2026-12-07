import { RichText } from '../../editor/components/RichText.jsx';

/** Card del blocco Testo: si scrive direttamente nella card. */
export function TextEditor({ block, ctx }) {
  return (
    <RichText
      value={ctx.text(block.html)}
      onChange={(html) => ctx.set(['html'], html, { translatable: true })}
      placeholder={ctx.placeholder(block.html, 'Scrivi qui. Digita / su una riga vuota per aggiungere un blocco.')}
      toolbar="always"
      onSlash={ctx.onSlash}
      className="rt-large"
      label="Testo del blocco"
    />
  );
}

export default { component: TextEditor, inline: ['html'] };
