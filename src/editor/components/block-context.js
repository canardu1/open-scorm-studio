/**
 * Contesto passato agli editor dei blocchi: lingua, lettura dei testi tradotti e
 * modifiche che passano dallo store (quindi annullabili).
 */
import * as cmd from '../model/commands.js';
import { stripHtml } from '../use-store.js';

export function blockContext({ store, block, lang, key, onSlash }) {
  const { defaultLanguage } = store.project.course;
  return {
    lang,
    defaultLang: defaultLanguage,
    text: (value) => (value && typeof value === 'object' ? value[lang] ?? '' : value ?? ''),
    /** Segnaposto: in un'altra lingua mostra il testo della lingua predefinita, da tradurre. */
    placeholder(value, fallback = '') {
      if (lang !== defaultLanguage && value && typeof value === 'object' && value[defaultLanguage]) {
        const source = stripHtml(value[defaultLanguage]);
        return `${defaultLanguage.toUpperCase()}: ${source.length > 120 ? source.slice(0, 117) + '…' : source}`;
      }
      return fallback;
    },
    set(path, value, { translatable = false, coalesce } = {}) {
      const key = coalesce === false ? undefined : coalesce || `${block.id}:${path.join('.')}:${translatable ? lang : ''}`;
      store.apply((p) => cmd.setBlockValue(p, block.id, path, value, { lang: translatable ? lang : undefined }), { coalesce: key });
    },
    addItem(list) {
      store.apply((p) => cmd.addListItem(p, block.id, list, { lang }));
    },
    removeItem(list, index) {
      store.apply((p) => cmd.removeListItem(p, block.id, list, index));
    },
    mediaUrl: (rel) => `rq://${key}/${rel.split('/').map(encodeURIComponent).join('/')}`,
    importMedia: (accept, title) => window.rq.importMedia({ accept, title }),
    onSlash
  };
}
