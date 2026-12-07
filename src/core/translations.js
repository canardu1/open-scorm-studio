/**
 * Testi da tradurre del corso, con chiavi stabili (fatte di id, non di posizioni):
 *   course.title · course.description · lesson.<id>.title
 *   block.<blockId>.<prop> · block.<blockId>.<lista>.<itemId>.<prop> (anche annidate)
 * Base della scheda Traduzioni e del CSV per i traduttori. Gira anche nel browser.
 */
import { walkProps } from '../blocks/schema.js';
import { isLocalized } from '../shared/i18n.js';
import { parseCsv } from './questions-csv.js';
import { _ } from '../shared/ui-i18n.js';

const filled = (v) => typeof v === 'string' && v.replace(/<[^>]*>/g, '').trim() !== '';

/** Elenco dei testi traducibili, nell'ordine del corso. */
export function translationEntries(project, registry) {
  const { course, lessons } = project;
  const out = [];
  out.push({ key: 'course.title', group: 'course', kind: 'text', label: _('Titolo del corso'), value: course.title, path: ['course', 'title'] });
  out.push({ key: 'course.description', group: 'course', kind: 'text', label: _('Descrizione del corso'), value: course.description || {}, path: ['course', 'description'] });
  for (const lesson of lessons) {
    out.push({ key: `lesson.${lesson.id}.title`, group: lesson.id, kind: 'text', label: _('Titolo della lezione'), value: lesson.title, path: ['lesson', lesson.id, 'title'] });
    for (const block of lesson.blocks) {
      const def = registry.get(block.type);
      if (!def) continue;
      walkProps(def, block, (spec, value, path) => {
        if (!spec.translatable || spec.kind === 'media') return;
        // Dagli indici delle liste agli id degli elementi
        const idPath = [];
        let node = block;
        const labels = [];
        for (const seg of path) {
          if (typeof seg === 'number') {
            node = node[seg];
            idPath.push(node?.id ?? seg);
            labels.push(String(seg + 1));
          } else {
            node = node?.[seg];
            idPath.push(seg);
          }
        }
        const label = [_(def.label), spec.label ? _(spec.label) : path[path.length - 1], labels.length ? labels.join('.') : ''].filter(Boolean).join(' · ');
        out.push({
          key: `block.${block.id}.${idPath.join('.')}`,
          group: lesson.id,
          blockId: block.id,
          kind: spec.kind === 'richtext' ? 'richtext' : 'text',
          label,
          value: isLocalized(value) ? value : {},
          path: ['block', block.id, ...path]
        });
      });
    }
  }
  return out;
}

/** Testi presenti nella lingua di partenza ma vuoti in quella di arrivo. */
export function isMissing(entry, lang, source) {
  return filled(entry.value?.[source]) && !filled(entry.value?.[lang]);
}

export function missingEntries(project, registry, lang) {
  const source = project.course.defaultLanguage;
  if (lang === source) return [];
  return translationEntries(project, registry).filter((e) => isMissing(e, lang, source));
}

/** Testi da tradurre per blocco e per lezione nella lingua indicata. */
export function missingByOwner(project, registry, lang) {
  const blocks = {};
  const lessons = {};
  for (const entry of missingEntries(project, registry, lang)) {
    if (entry.blockId) blocks[entry.blockId] = (blocks[entry.blockId] || 0) + 1;
    lessons[entry.group] = (lessons[entry.group] || 0) + 1;
  }
  return { blocks, lessons };
}

// ------------------------------------------------------------------ CSV

const quote = (value) => {
  const s = String(value ?? '');
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * CSV per i traduttori: una riga per testo, una colonna per lingua. Separatore «;» e BOM,
 * così Excel lo apre correttamente. La colonna «dove» aiuta il traduttore e viene ignorata.
 */
export function translationsToCsv(project, registry, { languages = project.course.languages, onlyMissing = null } = {}) {
  const source = project.course.defaultLanguage;
  let entries = translationEntries(project, registry);
  if (onlyMissing) entries = entries.filter((e) => isMissing(e, onlyMissing, source));
  const lessonNo = new Map(project.lessons.map((l, i) => [l.id, String(i + 1).padStart(2, '0')]));
  const rows = [['id', 'dove', ...languages]];
  for (const entry of entries) {
    const where = entry.group === 'course' ? entry.label : _('Lezione {n} · {label}', { n: lessonNo.get(entry.group), label: entry.label });
    rows.push([entry.key, where, ...languages.map((l) => entry.value?.[l] ?? '')]);
  }
  return String.fromCharCode(0xfeff) + rows.map((r) => r.map(quote).join(';')).join('\r\n') + '\r\n';
}

/**
 * Legge il CSV dei traduttori. Le colonne delle lingue sono quelle dell'intestazione che il corso
 * conosce; celle vuote non cancellano nulla. Restituisce { updates: [{ key, lang, value }], unknown, ignoredColumns }.
 */
export function translationsFromCsv(project, registry, text) {
  const rows = parseCsv(text);
  if (!rows.length) return { updates: [], unknown: [], ignoredColumns: [], errors: [_('Il file è vuoto.')] };
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idCol = header.indexOf('id');
  if (idCol < 0) return { updates: [], unknown: [], ignoredColumns: [], errors: [_('Manca la colonna «id» nella prima riga.')] };
  const known = new Set(project.course.languages);
  const langCols = [];
  const ignoredColumns = [];
  header.forEach((h, i) => {
    if (i === idCol || h === 'dove' || h === 'where' || !h) return;
    if (known.has(h)) langCols.push([h, i]);
    else ignoredColumns.push(rows[0][i]);
  });
  const entries = new Map(translationEntries(project, registry).map((e) => [e.key, e]));
  const updates = [];
  const unknown = [];
  for (const row of rows.slice(1)) {
    const key = row[idCol];
    if (!key) continue;
    const entry = entries.get(key);
    if (!entry) {
      unknown.push(key);
      continue;
    }
    for (const [lang, col] of langCols) {
      const value = row[col] ?? '';
      if (value === '' || value === (entry.value?.[lang] ?? '')) continue;
      updates.push({ key, lang, value });
    }
  }
  return { updates, unknown, ignoredColumns, errors: [] };
}

/** Percorso di scrittura per una chiave (vedi translationEntries). */
export function entryPath(project, registry, key) {
  return translationEntries(project, registry).find((e) => e.key === key)?.path || null;
}

const cache = new WeakMap();
/** missingByOwner con memoria: il progetto è immutabile, quindi basta ricordare il risultato. */
export function missingCounts(project, registry, lang) {
  let byLang = cache.get(project);
  if (!byLang) cache.set(project, (byLang = new Map()));
  if (!byLang.has(lang)) byLang.set(lang, missingByOwner(project, registry, lang));
  return byLang.get(lang);
}
