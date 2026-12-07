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
    /** list: nome della lista oppure percorso di una lista annidata, es. ['questions', 2, 'answers'] */
    addItem(list) {
      store.apply((p) => cmd.addListItem(p, block.id, list, { lang }));
    },
    appendItems(list, seeds) {
      store.apply((p) => cmd.appendListItems(p, block.id, list, seeds, { lang }));
    },
    removeItem(list, index) {
      store.apply((p) => cmd.removeListItem(p, block.id, list, index));
    },
    moveItem(list, from, to) {
      store.apply((p) => cmd.moveListItem(p, block.id, list, from, to));
    },
    /** Contesto per un elemento di una lista: i percorsi diventano relativi all'elemento. */
    child(prefix) {
      const parent = this;
      const at = (path) => prefix.concat(Array.isArray(path) ? path : [path]);
      return {
        ...parent,
        set: (path, value, options) => parent.set(at(path), value, options),
        addItem: (list) => parent.addItem(at(list)),
        removeItem: (list, index) => parent.removeItem(at(list), index),
        moveItem: (list, from, to) => parent.moveItem(at(list), from, to),
        onSlash: undefined
      };
    },
    mediaUrl: (rel) => `rq://${key}/${rel.split('/').map(encodeURIComponent).join('/')}`,
    importMedia: (accept, title) => window.rq.importMedia({ accept, title }),
    readTextFile: (accept, title) => window.rq.readTextFile({ accept, title }),
    onSlash
  };
}
