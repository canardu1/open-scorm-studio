import { MediaPicker, Segmented } from '../shared/ItemsEditor.jsx';
import definition, { parseVideoUrl } from './definition.js';
import { _ } from '../../shared/ui-i18n.js';

export function VideoEditor({ block, ctx }) {
  const isFile = block.source === 'file';
  const src = ctx.text(block.src);
  const fallback = !src && block.src?.[ctx.defaultLang];
  const shown = src || fallback;
  const url = ctx.text(block.url);
  const parsed = parseVideoUrl(url || block.url?.[ctx.defaultLang]);
  const provider = block.source === 'vimeo' ? 'Vimeo' : 'YouTube';
  return (
    <div class="media-editor">
      <Segmented label={_('Origine del video')} value={block.source} options={definition.props.source.options} onChange={(v) => ctx.set(['source'], v, { coalesce: false })} />
      <input
        type="text"
        class="item-title"
        value={ctx.text(block.title)}
        placeholder={ctx.placeholder(block.title, _('Titolo (facoltativo)'))}
        aria-label={_('Titolo del video')}
        onInput={(e) => ctx.set(['title'], e.currentTarget.value, { translatable: true })}
      />
      {isFile ? (
        <>
          <MediaPicker
            ctx={ctx}
            value={src}
            fallback={fallback}
            accept={definition.props.src.accept}
            title={_('Scegli un video MP4')}
            emptyLabel={_('Nessun video')}
            onPick={(rel) => ctx.set(['src'], rel, { translatable: true, coalesce: false })}
          />
          <div class="field">
            <span class="field-label">{_('Sottotitoli {lang} (file .vtt)', { lang: ctx.lang.toUpperCase() })}</span>
            <MediaPicker
              ctx={ctx}
              value={block.captions?.[ctx.lang] || ''}
              accept={definition.props.captions.accept}
              title={_('Scegli i sottotitoli (WebVTT)')}
              emptyLabel={_('Nessun sottotitolo per questa lingua')}
              onPick={(rel) => ctx.set(['captions'], rel, { translatable: true, coalesce: false })}
            />
          </div>
          {shown && <video class="video-preview" controls preload="metadata" src={ctx.mediaUrl(shown)} poster={block.poster ? ctx.mediaUrl(block.poster) : undefined} />}
        </>
      ) : (
        <label class="field">
          <span class="field-label">{_('Link {provider} ({lang})', { provider, lang: ctx.lang.toUpperCase() })}</span>
          <input
            type="url"
            value={url}
            placeholder={ctx.placeholder(block.url, block.source === 'vimeo' ? 'https://vimeo.com/…' : 'https://www.youtube.com/watch?v=…')}
            onInput={(e) => ctx.set(['url'], e.currentTarget.value.trim(), { translatable: true })}
          />
          <span class={`field-hint${parsed && parsed.provider !== block.source ? ' is-warning' : ''}`}>
            {!parsed
              ? _('Incolla il link della pagina del video. Serve una connessione a internet quando si segue il corso.')
              : parsed.provider !== block.source
                ? _("È un link {provider}: cambia l'origine.", { provider: parsed.provider === 'vimeo' ? 'Vimeo' : 'YouTube' })
                : url
                  ? _('Video riconosciuto: {provider} · {id}', { provider, id: parsed.id })
                  : _('Video riconosciuto: {provider} · {id} (link della lingua {lang})', { provider, id: parsed.id, lang: ctx.defaultLang.toUpperCase() })}
          </span>
        </label>
      )}
    </div>
  );
}

export default {
  component: VideoEditor,
  inline: ['source', 'src', 'url', 'title'],
  subtitle: (block) => {
    const label = definition.props.source.options[block.source];
    return [label ? _(label) : '', block.requireFull ? _('fino alla fine') : ''].filter(Boolean).join(' · ');
  }
};
