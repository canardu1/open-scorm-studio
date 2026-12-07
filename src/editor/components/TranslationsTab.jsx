/**
 * Scheda Traduzioni: la lingua di partenza accanto a quella da tradurre, testo per testo.
 * Export e import del CSV per i traduttori.
 */
import { Fragment } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { blockDefinitions } from '../../blocks/definitions.js';
import * as cmd from '../model/commands.js';
import { translationEntries, isMissing, translationsToCsv, translationsFromCsv } from '../../core/translations.js';
import { languageName } from './TopBar.jsx';
import { RichText } from './RichText.jsx';
import { stripHtml, pad2 } from '../use-store.js';
import { _ } from '../../shared/ui-i18n.js';

// Dentro un paragrafo i tag spariscono senza lasciare spazi (es. <strong>rischio</strong>,).
const paragraphs = (html) => String(html || '').split(/<\/(?:p|h[1-6]|li|div)>|<br\s*\/?>/i).map((p) => stripHtml(p.replace(/<[^>]*>/g, ''))).filter(Boolean);

export function TranslationsTab({ store, state }) {
  const { project } = state;
  const { course } = project;
  const source = course.defaultLanguage;
  const others = course.languages.filter((l) => l !== source);
  const target = others.includes(state.lang) ? state.lang : others[0];
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [report, setReport] = useState(null);
  const entries = useMemo(() => translationEntries(project, blockDefinitions), [project]);

  if (!target) {
    return (
      <div class="page">
        <section class="card panel page-section">
          <div class="kicker accent">{_('Traduzioni')}</div>
          <h2 class="display panel-title">{_('Una sola lingua')}</h2>
          <p>{_('Il corso è solo in {language}. Aggiungi una lingua dalla scheda Impostazioni per tradurlo.', { language: languageName(source) })}</p>
        </section>
      </div>
    );
  }

  const missing = entries.filter((e) => isMissing(e, target, source));
  const shown = onlyMissing ? missing : entries;
  const lessonNo = new Map(project.lessons.map((l, i) => [l.id, i + 1]));
  const lessonTitle = new Map(project.lessons.map((l) => [l.id, l.title[source] || '']));

  const exportCsv = async () => {
    const content = translationsToCsv(project, blockDefinitions, { onlyMissing: onlyMissing ? target : null });
    const name = (course.title[source] || 'corso').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() + '-traduzioni.csv';
    const saved = await window.rq.saveTextFile({ content, defaultName: name, title: _('Esporta il CSV per i traduttori') });
    if (saved) setReport({ ok: _('CSV salvato: {path}', { path: saved.path }) });
  };
  const importCsv = async () => {
    const file = await window.rq.readTextFile({ accept: ['csv', 'txt'], title: _('Importa le traduzioni') });
    if (!file) return;
    const result = translationsFromCsv(project, blockDefinitions, file.content);
    if (result.errors.length) return setReport({ errors: result.errors });
    if (result.updates.length) store.apply((p) => cmd.applyTranslations(p, result.updates, translationEntries(p, blockDefinitions)));
    setReport({ ok: result.updates.length === 1 ? _('{n} testo aggiornato da {file}.', { n: 1, file: file.name }) : _('{n} testi aggiornati da {file}.', { n: result.updates.length, file: file.name }), unknown: result.unknown, ignored: result.ignoredColumns });
  };

  let lastGroup = null;
  return (
    <div class="page translations-page">
      <section class="card panel page-section">
        <div class="kicker accent">{_('Traduzioni')}</div>
        <h2 class="display panel-title">{languageName(source)} → {languageName(target)}</h2>
        <div class="translations-bar">
          {others.length > 1 && (
            <select value={target} onChange={(e) => store.setUi({ lang: e.currentTarget.value })} aria-label={_('Lingua da tradurre')}>
              {others.map((l) => <option value={l}>{languageName(l)}</option>)}
            </select>
          )}
          <span class={`chip${missing.length ? ' is-warning' : ' is-ok'}`}>{missing.length === 1 ? _('{n} testo da tradurre', { n: 1 }) : missing.length ? _('{n} testi da tradurre', { n: missing.length }) : _('Tutto tradotto')}</span>
          <label class="check-label"><input type="checkbox" class="check" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.currentTarget.checked)} /> {_('Solo da tradurre')}</label>
          <span class="spacer" />
          <button type="button" class="btn" onClick={exportCsv}>{_('Esporta CSV…')}</button>
          <button type="button" class="btn" onClick={importCsv}>{_('Importa CSV…')}</button>
        </div>
        {report && (
          <div class={`notice ${report.errors ? 'is-error' : 'is-ok'}`} role="status">
            {report.ok && <strong>{report.ok}</strong>}
            {report.errors && <ul>{report.errors.map((e) => <li>{e}</li>)}</ul>}
            {report.unknown?.length > 0 && <p>{report.unknown.length === 1 ? _('{n} riga non corrisponde a nessun testo del corso (forse eliminato): ignorata.', { n: 1 }) : _('{n} righe non corrispondono a nessun testo del corso (forse eliminati): ignorate.', { n: report.unknown.length })}</p>}
            {report.ignored?.length > 0 && <p>{_('Colonne ignorate: {columns}.', { columns: report.ignored.join(', ') })}</p>}
            <button type="button" class="btn-link" onClick={() => setReport(null)}>{_('Chiudi')}</button>
          </div>
        )}
        <p class="field-hint">{_('Il CSV ha una riga per testo e una colonna per lingua; la colonna «id» non va modificata. Le celle vuote non cancellano nulla.')}</p>
      </section>

      <section class="card panel translations-table">
        {shown.length === 0 && <p class="field-hint">{_('Nessun testo da tradurre in {language}.', { language: languageName(target) })}</p>}
        {shown.map((entry) => {
          const head = entry.group !== lastGroup;
          lastGroup = entry.group;
          const set = (value) => store.apply((p) => cmd.setTranslation(p, entry.path, target, value), { coalesce: 'tr-' + entry.key });
          const todo = isMissing(entry, target, source);
          return (
            <Fragment key={entry.key}>
              {head && <h3 class="translations-group">{entry.group === 'course' ? _('Corso') : _('Lezione {n} · {title}', { n: pad2(lessonNo.get(entry.group)), title: lessonTitle.get(entry.group) })}</h3>}
              <div class={`translation-row${todo ? ' is-missing' : ''}`} data-key={entry.key}>
                <div class="translation-label kicker">{entry.label}</div>
                {entry.kind === 'richtext'
                  // Paragrafi come testo semplice: niente HTML del progetto inserito nella pagina.
                  ? <div class="translation-source">{paragraphs(entry.value?.[source]).map((t) => <p>{t}</p>)}</div>
                  : <div class="translation-source">{entry.value?.[source] || <em>{_('(vuoto)')}</em>}</div>}
                <div class="translation-target">
                  {entry.kind === 'richtext'
                    ? <RichText value={entry.value?.[target] || ''} onChange={set} placeholder={stripHtml(entry.value?.[source] || '')} headings={false} label={entry.label} />
                    : <textarea rows={1} value={entry.value?.[target] || ''} placeholder={entry.value?.[source] || ''} onInput={(e) => set(e.currentTarget.value)} />}
                </div>
              </div>
            </Fragment>
          );
        })}
      </section>
    </div>
  );
}
