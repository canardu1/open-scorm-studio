/**
 * Lingua dell'interfaccia dell'editor (non del corso). I testi nel codice sono in italiano e
 * fanno da chiave: _('Nuovo corso') restituisce la traduzione nella lingua attiva.
 * Variabili: _('{n} blocchi', { n: 3 }). I dizionari stanno in src/shared/strings-en/ e li
 * registra chi ne ha bisogno (editor e processo principale): il player non li include.
 *
 * Regola: tradurre quando il testo serve (al render), mai al caricamento del modulo,
 * altrimenti resta nella lingua di partenza.
 */
export const UI_LANGUAGES = ['it', 'en'];
let current = 'it';
const dictionaries = {};

export function setUiLanguage(lang) {
  current = UI_LANGUAGES.includes(lang) ? lang : 'en';
}

export function uiLanguage() {
  return current;
}

export function registerStrings(lang, map) {
  dictionaries[lang] = Object.assign(dictionaries[lang] || {}, map);
}

export function hasTranslation(lang, text) {
  return Object.prototype.hasOwnProperty.call(dictionaries[lang] || {}, text);
}

export function _(text, vars) {
  let out = current === 'it' ? text : dictionaries[current]?.[text] ?? text;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, key) => (key in vars ? String(vars[key]) : m));
  return out;
}

/** Lingua dell'interfaccia dalla lingua del sistema: italiano per it-*, inglese per tutto il resto. */
export function uiLanguageFromLocale(locale) {
  return /^it\b/i.test(String(locale || '')) ? 'it' : 'en';
}
