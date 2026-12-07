/**
 * Blocco Video: MP4 locale, Vimeo o YouTube; poster; visione completa obbligatoria.
 * Stato nel player: { viewed, ended, position }  (position: secondi più avanti già visti)
 * Sottotitoli: un file VTT per lingua in captions; si vede quello della lingua corrente.
 */
import { _ } from '../../shared/ui-i18n.js';

/** Riconosce un link YouTube o Vimeo. Restituisce { provider, id, hash } oppure null. */
export function parseVideoUrl(url) {
  const value = String(url || '').trim();
  if (!value) return null;
  let m = value.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (m) return { provider: 'youtube', id: m[1] };
  m = value.match(/vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)(?:\/([A-Za-z0-9]+))?(?:\?(?:.*&)?h=([A-Za-z0-9]+))?/);
  if (m) return { provider: 'vimeo', id: m[1], hash: m[2] || m[3] || '' };
  return null;
}

/** Indirizzo dell'iframe per YouTube o Vimeo, con le API per sapere quando il video finisce. */
export function embedUrl(parsed, { lang = '' } = {}) {
  if (!parsed) return '';
  if (parsed.provider === 'youtube') {
    return `https://www.youtube-nocookie.com/embed/${parsed.id}?enablejsapi=1&rel=0&playsinline=1${lang ? '&hl=' + lang + '&cc_lang_pref=' + lang : ''}`;
  }
  return `https://player.vimeo.com/video/${parsed.id}?${parsed.hash ? 'h=' + parsed.hash + '&' : ''}api=1&dnt=1${lang ? '&texttrack=' + lang : ''}`;
}

export default {
  type: 'video',
  label: 'Video',
  description: 'MP4, Vimeo o YouTube',
  scored: false,
  props: {
    source: {
      kind: 'enum',
      label: 'Origine',
      values: ['file', 'vimeo', 'youtube'],
      options: { file: 'File MP4', vimeo: 'Vimeo', youtube: 'YouTube' },
      default: 'file'
    },
    src: { kind: 'media', translatable: true, label: 'File video', accept: ['mp4', 'm4v', 'webm'] },
    url: { kind: 'text', translatable: true, default: '', label: 'Link del video' },
    poster: { kind: 'media', label: 'Immagine di copertina', accept: ['png', 'jpg', 'jpeg', 'webp'] },
    /** Sottotitoli WebVTT, uno per lingua (solo per i file MP4: YouTube e Vimeo hanno i loro). */
    captions: { kind: 'media', translatable: true, label: 'Sottotitoli (VTT)', accept: ['vtt'] },
    title: { kind: 'text', translatable: true, default: '', label: 'Titolo' },
    requireFull: { kind: 'boolean', default: false, label: 'Completato solo se visto fino alla fine' }
  },
  isComplete(block, state) {
    return block.requireFull ? Boolean(state?.ended) : Boolean(state?.viewed);
  },
  validate(block, { defaultLanguage }) {
    if (block.source === 'file') {
      return block.src?.[defaultLanguage] ? [] : [`src: ${_('manca il file video nella lingua predefinita ({lang})', { lang: defaultLanguage })}`];
    }
    const parsed = parseVideoUrl(block.url?.[defaultLanguage]);
    if (!parsed) return [`url: ${_('serve un link {provider} valido ({lang})', { provider: block.source === 'vimeo' ? 'Vimeo' : 'YouTube', lang: defaultLanguage })}`];
    if (parsed.provider !== block.source) return [`url: ${_("il link è di {provider}, ma l'origine scelta è un'altra", { provider: parsed.provider === 'vimeo' ? 'Vimeo' : 'YouTube' })}`];
    return [];
  }
};
