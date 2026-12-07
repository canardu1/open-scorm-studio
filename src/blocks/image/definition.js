/** Blocco Immagine: file (anche diverso per lingua), testo alternativo, didascalia, larghezza. */
import { _ } from '../../shared/ui-i18n.js';

export default {
  type: 'image',
  label: 'Immagine',
  description: 'Con didascalia',
  scored: false,
  props: {
    src: { kind: 'media', translatable: true, required: true, label: 'Immagine', accept: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'] },
    alt: { kind: 'text', translatable: true, default: '', label: 'Testo alternativo' },
    caption: { kind: 'text', translatable: true, default: '', label: 'Didascalia' },
    width: {
      kind: 'enum',
      label: 'Larghezza',
      values: ['medium', 'small', 'full'],
      options: { medium: 'Media', small: 'Piccola', full: 'Piena' },
      default: 'medium'
    }
  },
  isComplete(block, state) {
    return Boolean(state?.viewed);
  },
  validate(block, { defaultLanguage }) {
    const errors = [];
    if (!block.src?.[defaultLanguage]) errors.push(`src: ${_("manca l'immagine nella lingua predefinita ({lang})", { lang: defaultLanguage })}`);
    return errors;
  }
};
