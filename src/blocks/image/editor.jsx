import { IconImage } from '../../editor/components/icons.jsx';
import definition from './definition.js';

/** Card del blocco Immagine: anteprima, scelta del file, testo alternativo e didascalia. */
export function ImageEditor({ block, ctx }) {
  const src = ctx.text(block.src);
  const fallback = !src && block.src?.[ctx.defaultLang];
  const shown = src || fallback;
  const choose = async () => {
    const rel = await ctx.importMedia(definition.props.src.accept, 'Scegli un\'immagine');
    if (rel) ctx.set(['src'], rel, { translatable: true, coalesce: false });
  };
  return (
    <div class="image-editor">
      <button type="button" class={`image-drop${shown ? ' has-image' : ''}`} onClick={choose}>
        {shown ? (
          <img src={ctx.mediaUrl(shown)} alt="" />
        ) : (
          <span class="image-empty"><IconImage /> Scegli un'immagine</span>
        )}
        {shown && <span class="image-replace">{fallback ? `Usa un'immagine per ${ctx.lang.toUpperCase()}` : 'Sostituisci'}</span>}
      </button>
      {fallback && <p class="field-hint">Mostrata l'immagine della lingua {ctx.defaultLang.toUpperCase()}.</p>}
      <div class="image-fields">
        <label class="field">
          <span class="field-label">Testo alternativo</span>
          <input
            type="text"
            value={ctx.text(block.alt)}
            placeholder={ctx.placeholder(block.alt, 'Descrivi l\'immagine per chi non la vede')}
            onInput={(e) => ctx.set(['alt'], e.currentTarget.value, { translatable: true })}
          />
        </label>
        <label class="field">
          <span class="field-label">Didascalia</span>
          <input
            type="text"
            value={ctx.text(block.caption)}
            placeholder={ctx.placeholder(block.caption, 'Facoltativa')}
            onInput={(e) => ctx.set(['caption'], e.currentTarget.value, { translatable: true })}
          />
        </label>
      </div>
    </div>
  );
}

export default { component: ImageEditor, inline: ['src', 'alt', 'caption'] };
