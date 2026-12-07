/**
 * Testi traducibili: ogni testo traducibile è un oggetto { codiceLingua: testo }.
 * Codice condiviso da editor, export e player: niente DOM, niente Node.
 */

export function isLocalized(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Restituisce il testo nella lingua richiesta, poi nella lingua di riserva, poi il primo disponibile. */
export function t(value, lang, fallbackLang) {
  if (value == null) return '';
  if (!isLocalized(value)) return String(value);
  if (lang && value[lang]) return value[lang];
  if (fallbackLang && value[fallbackLang]) return value[fallbackLang];
  for (const key of Object.keys(value)) {
    if (value[key]) return value[key];
  }
  return '';
}

export function localized(lang, text = '') {
  return { [lang]: text };
}

/** Lingue del corso in cui il testo manca o è vuoto. */
export function missingLanguages(value, languages) {
  if (!isLocalized(value)) return languages.slice();
  return languages.filter((lang) => !String(value[lang] ?? '').trim());
}

/** "it-IT", "it_it", "IT" → "it" */
export function primaryLanguage(code) {
  return String(code || '').trim().toLowerCase().split(/[-_]/)[0];
}

/** Sceglie la lingua del corso più vicina a quella preferita dall'utente, oppure null. */
export function matchLanguage(preferred, available) {
  if (!preferred) return null;
  const wanted = String(preferred).toLowerCase();
  const exact = available.find((lang) => lang.toLowerCase() === wanted);
  if (exact) return exact;
  const primary = primaryLanguage(wanted);
  return available.find((lang) => primaryLanguage(lang) === primary) || null;
}
