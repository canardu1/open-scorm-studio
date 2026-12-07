import { MediaPicker, Segmented } from '../shared/ItemsEditor.jsx';
import definition, { parseVideoUrl } from './definition.js';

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
      <Segmented label="Origine del video" value={block.source} options={definition.props.source.options} onChange={(v) => ctx.set(['source'], v, { coalesce: false })} />
      <input
        type="text"
        class="item-title"
        value={ctx.text(block.title)}
        placeholder={ctx.placeholder(block.title, 'Titolo (facoltativo)')}
        aria-label="Titolo del video"
        onInput={(e) => ctx.set(['title'], e.currentTarget.value, { translatable: true })}
      />
      {isFile ? (
        <>
          <MediaPicker
            ctx={ctx}
            value={src}
            fallback={fallback}
            accept={definition.props.src.accept}
            title="Scegli un video MP4"
            emptyLabel="Nessun video"
            onPick={(rel) => ctx.set(['src'], rel, { translatable: true, coalesce: false })}
          />
          <div class="field">
            <span class="field-label">Sottotitoli {ctx.lang.toUpperCase()} (file .vtt)</span>
            <MediaPicker
              ctx={ctx}
              value={block.captions?.[ctx.lang] || ''}
              accept={definition.props.captions.accept}
              title="Scegli i sottotitoli (WebVTT)"
              emptyLabel="Nessun sottotitolo per questa lingua"
              onPick={(rel) => ctx.set(['captions'], rel, { translatable: true, coalesce: false })}
            />
          </div>
          {shown && <video class="video-preview" controls preload="metadata" src={ctx.mediaUrl(shown)} poster={block.poster ? ctx.mediaUrl(block.poster) : undefined} />}
        </>
      ) : (
        <label class="field">
          <span class="field-label">Link {provider} ({ctx.lang.toUpperCase()})</span>
          <input
            type="url"
            value={url}
            placeholder={ctx.placeholder(block.url, block.source === 'vimeo' ? 'https://vimeo.com/…' : 'https://www.youtube.com/watch?v=…')}
            onInput={(e) => ctx.set(['url'], e.currentTarget.value.trim(), { translatable: true })}
          />
          <span class={`field-hint${parsed && parsed.provider !== block.source ? ' is-warning' : ''}`}>
            {!parsed
              ? 'Incolla il link della pagina del video. Serve una connessione a internet quando si segue il corso.'
              : parsed.provider !== block.source
                ? `È un link ${parsed.provider === 'vimeo' ? 'Vimeo' : 'YouTube'}: cambia l'origine.`
                : `Video riconosciuto: ${provider} · ${parsed.id}${url ? '' : ` (link della lingua ${ctx.defaultLang.toUpperCase()})`}`}
          </span>
        </label>
      )}
    </div>
  );
}

export default {
  component: VideoEditor,
  inline: ['source', 'src', 'url', 'title'],
  subtitle: (block) => [definition.props.source.options[block.source], block.requireFull ? 'fino alla fine' : ''].filter(Boolean).join(' · ')
};
