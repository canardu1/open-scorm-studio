import { RichText } from '../../editor/components/RichText.jsx';
import { IconClose, IconPlus, IconUp, IconDown } from '../../editor/components/icons.jsx';
import { _ } from '../../shared/ui-i18n.js';

/**
 * Elenco modificabile di elementi con un titolo e un testo ricco (sezioni, schede, carte).
 * fields: { title: { name, placeholder }, body: { name, placeholder } }
 * itemLabel, addLabel, removeLabel e i placeholder arrivano già tradotti da chi lo usa.
 */
export function ItemsEditor({ block, ctx, list, fields, itemLabel, addLabel, removeLabel, min = 1 }) {
  const items = block[list] || [];
  return (
    <div class="items-editor">
      {items.map((item, index) => (
        <div class="item-card" key={item.id}>
          <div class="item-head">
            <span class="kicker">{itemLabel} {String(index + 1).padStart(2, '0')}</span>
            <span class="item-actions">
              <button type="button" class="icon-btn" title={_('Sposta su')} disabled={index === 0} onClick={() => ctx.moveItem(list, index, index - 1)}><IconUp /></button>
              <button type="button" class="icon-btn" title={_('Sposta giù')} disabled={index === items.length - 1} onClick={() => ctx.moveItem(list, index, index + 1)}><IconDown /></button>
              <button type="button" class="icon-btn" title={removeLabel} disabled={items.length <= min} onClick={() => ctx.removeItem(list, index)}><IconClose /></button>
            </span>
          </div>
          <input
            type="text"
            class="item-title"
            value={ctx.text(item[fields.title.name])}
            placeholder={ctx.placeholder(item[fields.title.name], fields.title.placeholder)}
            aria-label={`${fields.title.placeholder} ${index + 1}`}
            onInput={(e) => ctx.set([list, index, fields.title.name], e.currentTarget.value, { translatable: true })}
          />
          <RichText
            value={ctx.text(item[fields.body.name])}
            onChange={(html) => ctx.set([list, index, fields.body.name], html, { translatable: true })}
            placeholder={ctx.placeholder(item[fields.body.name], fields.body.placeholder)}
            toolbar="focus"
            className="rt-item"
            label={`${fields.body.placeholder} ${index + 1}`}
          />
        </div>
      ))}
      <button type="button" class="answer-add" onClick={() => ctx.addItem(list)}>
        <IconPlus /> {addLabel}
      </button>
    </div>
  );
}

/** Scelta tra poche opzioni come pulsanti affiancati (al posto di una select). Le etichette delle opzioni sono in italiano e si traducono qui. */
export function Segmented({ value, options, onChange, label }) {
  return (
    <div class="segmented segmented-inline" role="radiogroup" aria-label={label}>
      {Object.entries(options).map(([key, text]) => (
        <button type="button" role="radio" aria-checked={value === key} class={value === key ? 'is-active' : ''} onClick={() => value !== key && onChange(key)}>
          {_(text)}
        </button>
      ))}
    </div>
  );
}

/** Scelta di un file della cartella media/, con il nome del file e il pulsante per cambiarlo. */
export function MediaPicker({ ctx, value, fallback, accept, title, emptyLabel, onPick }) {
  const choose = async () => {
    const rel = await ctx.importMedia(accept, title);
    if (rel) onPick(rel);
  };
  return (
    <div class="media-picker">
      <span class={`media-name${value ? '' : ' is-empty'}`}>{value || (fallback ? _('{file} (lingua {lang})', { file: fallback, lang: ctx.defaultLang.toUpperCase() }) : emptyLabel)}</span>
      <button type="button" class="btn btn-small" onClick={choose}>{value ? _('Sostituisci…') : _('Scegli…')}</button>
    </div>
  );
}
