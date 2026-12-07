import { RichText } from '../../editor/components/RichText.jsx';
import { MediaPicker } from '../shared/ItemsEditor.jsx';
import definition from './definition.js';
import { _ } from '../../shared/ui-i18n.js';

export function AudioEditor({ block, ctx }) {
  const src = ctx.text(block.src);
  const fallback = !src && block.src?.[ctx.defaultLang];
  const shown = src || fallback;
  return (
    <div class="media-editor">
      <input
        type="text"
        class="item-title"
        value={ctx.text(block.title)}
        placeholder={ctx.placeholder(block.title, _('Titolo (facoltativo)'))}
        aria-label={_("Titolo dell'audio")}
        onInput={(e) => ctx.set(['title'], e.currentTarget.value, { translatable: true })}
      />
      <MediaPicker
        ctx={ctx}
        value={src}
        fallback={fallback}
        accept={definition.props.src.accept}
        title={_('Scegli un file audio')}
        emptyLabel={_('Nessun file audio')}
        onPick={(rel) => ctx.set(['src'], rel, { translatable: true, coalesce: false })}
      />
      {shown && <audio controls preload="metadata" src={ctx.mediaUrl(shown)} />}
      <div class="field">
        <span class="field-label">{_('Trascrizione')}</span>
        <RichText
          value={ctx.text(block.transcript)}
          onChange={(html) => ctx.set(['transcript'], html, { translatable: true })}
          placeholder={ctx.placeholder(block.transcript, _("Il testo dell'audio, per chi non può ascoltarlo"))}
          toolbar="focus"
          headings={false}
          label={_('Trascrizione')}
        />
      </div>
    </div>
  );
}

export default { component: AudioEditor, inline: ['src', 'title', 'transcript'], subtitle: (block) => (block.requireFull ? _('Fino alla fine') : '') };
