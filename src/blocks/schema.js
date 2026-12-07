/**
 * Strumenti generici sullo schema dei blocchi. Ogni definizione di blocco dichiara
 * le sue proprietà in `props`; da lì derivano valori predefiniti, testi traducibili,
 * file media referenziati e validazione di base.
 *
 * Tipi di proprietà (kind):
 *   richtext  HTML con formattazione (editor TipTap)
 *   text      testo semplice
 *   media     percorso relativo alla cartella del progetto (es. "media/foto.jpg")
 *   enum      uno dei valori in `values`
 *   number    numero, con `min` e `max` opzionali
 *   boolean   vero/falso
 *   list      elenco di elementi, ciascuno con le proprietà in `item`
 *
 * `translatable: true` significa che il valore è un oggetto per lingua: { it: "...", en: "..." }.
 */

import { isLocalized, missingLanguages } from '../shared/i18n.js';
import { _ } from '../shared/ui-i18n.js';

/** Campi presenti in ogni blocco, oltre alle proprietà del tipo. */
export const COMMON_FIELDS = ['id', 'type', 'label', 'cssClass'];

export function generateId(prefix = 'b') {
  const random = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${prefix}-${random}`;
}

function defaultValue(spec, lang) {
  if (spec.kind === 'list') {
    const items = typeof spec.default === 'function' ? spec.default() : (spec.default || []);
    return items.map((item) => createItem(spec, lang, item));
  }
  const base = typeof spec.default === 'function' ? spec.default() : spec.default;
  if (spec.translatable) return { [lang]: base ?? '' };
  if (base !== undefined) return base;
  if (spec.kind === 'boolean') return false;
  if (spec.kind === 'number') return spec.min ?? 0;
  if (spec.kind === 'enum') return spec.values[0];
  return '';
}

/** Crea un elemento di una lista; `seed` può fornire valori iniziali non tradotti. */
export function createItem(listSpec, lang, seed = {}) {
  const item = { id: seed.id || generateId('i') };
  for (const [name, spec] of Object.entries(listSpec.item)) {
    if (seed[name] !== undefined && spec.kind === 'list') {
      item[name] = (Array.isArray(seed[name]) ? seed[name] : []).map((child) => createItem(spec, lang, child));
    } else if (seed[name] !== undefined) {
      item[name] = spec.translatable && !isLocalized(seed[name]) ? { [lang]: seed[name] } : seed[name];
    } else {
      item[name] = defaultValue(spec, lang);
    }
  }
  return item;
}

/** Crea un nuovo blocco con tutti i valori predefiniti. */
export function createBlock(definition, { lang = 'it', id } = {}) {
  const block = { id: id || generateId('b'), type: definition.type, label: '', cssClass: '' };
  for (const [name, spec] of Object.entries(definition.props)) {
    block[name] = defaultValue(spec, lang);
  }
  return block;
}

/**
 * Visita ogni valore di una proprietà del blocco, anche dentro le liste.
 * fn(spec, value, path) dove path è es. ["answers", 2, "text"].
 */
export function walkProps(definition, block, fn) {
  const visit = (props, target, base) => {
    for (const [name, spec] of Object.entries(props)) {
      const value = target?.[name];
      const path = base.concat(name);
      if (spec.kind === 'list') {
        (Array.isArray(value) ? value : []).forEach((item, index) => visit(spec.item, item, path.concat(index)));
      } else {
        fn(spec, value, path);
      }
    }
  };
  visit(definition.props, block, []);
}

/** Tutti i testi traducibili del blocco: [{ path, value }]. Base dell'export CSV per i traduttori. */
export function translatableTexts(definition, block) {
  const out = [];
  walkProps(definition, block, (spec, value, path) => {
    if (spec.translatable && spec.kind !== 'media') out.push({ path, value });
  });
  return out;
}

/** Tutti i file media del blocco, in ogni lingua. */
export function mediaPaths(definition, block) {
  const out = new Set();
  walkProps(definition, block, (spec, value) => {
    if (spec.kind !== 'media' || !value) return;
    if (isLocalized(value)) Object.values(value).forEach((v) => v && out.add(v));
    else out.add(value);
  });
  return [...out];
}

/** Sostituisce i percorsi media (usato dall'export se rinomina i file). */
export function mapMedia(definition, block, mapper) {
  const copy = JSON.parse(JSON.stringify(block));
  const visit = (props, target) => {
    for (const [name, spec] of Object.entries(props)) {
      if (!target || target[name] == null) continue;
      if (spec.kind === 'list') target[name].forEach((item) => visit(spec.item, item));
      else if (spec.kind === 'media') {
        const v = target[name];
        if (isLocalized(v)) for (const k of Object.keys(v)) v[k] = v[k] ? mapper(v[k]) : v[k];
        else if (v) target[name] = mapper(v);
      }
    }
  };
  visit(definition.props, copy);
  return copy;
}

/** Validazione generica dalle proprietà dichiarate, più `definition.validate` se presente. */
export function validateBlock(definition, block, { languages = [], defaultLanguage } = {}) {
  const errors = [];
  const where = (path) => path.join('.');
  walkProps(definition, block, (spec, value, path) => {
    if (spec.translatable) {
      if (value != null && !isLocalized(value)) {
        errors.push(`${where(path)}: ` + _('deve essere un oggetto per lingua'));
        return;
      }
      if (spec.required && defaultLanguage && missingLanguages(value, [defaultLanguage]).length) {
        errors.push(`${where(path)}: ` + _('manca il testo nella lingua predefinita ({lang})', { lang: defaultLanguage }));
      }
      return;
    }
    if (spec.kind === 'enum' && !spec.values.includes(value)) {
      errors.push(`${where(path)}: ` + _('valore non ammesso "{value}"', { value }));
    }
    if (spec.kind === 'number') {
      if (typeof value !== 'number' || Number.isNaN(value)) errors.push(`${where(path)}: ` + _('deve essere un numero'));
      else if ((spec.min != null && value < spec.min) || (spec.max != null && value > spec.max)) {
        errors.push(`${where(path)}: ` + _('fuori intervallo'));
      }
    }
    if (spec.kind === 'boolean' && typeof value !== 'boolean') errors.push(`${where(path)}: ` + _('deve essere vero o falso'));
    if (spec.required && (spec.kind === 'media' || spec.kind === 'text') && !value) {
      errors.push(`${where(path)}: ` + _('obbligatorio'));
    }
  });
  if (typeof definition.validate === 'function') {
    errors.push(...definition.validate(block, { languages, defaultLanguage }));
  }
  return errors;
}
