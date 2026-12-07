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

const paragraphs = (html) => String(html || '').split(/<\/(?:p|h[1-6]|li|div)>|<br\s*\/?>/i).map(stripHtml).map((t) => t.trim()).filter(Boolean);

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
          <div class="kicker accent">Traduzioni</div>
          <h2 class="display panel-title">Una sola lingua</h2>
          <p>Il corso è solo in {languageName(source)}. Aggiungi una lingua dalla scheda Impostazioni per tradurlo.</p>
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
    const saved = await window.rq.saveTextFile({ content, defaultName: name, title: 'Esporta il CSV per i traduttori' });
    if (saved) setReport({ ok: `CSV salvato: ${saved.path}` });
  };
  const importCsv = async () => {
    const file = await window.rq.readTextFile({ accept: ['csv', 'txt'], title: 'Importa le traduzioni' });
    if (!file) return;
    const result = translationsFromCsv(project, blockDefinitions, file.content);
    if (result.errors.length) return setReport({ errors: result.errors });
    if (result.updates.length) store.apply((p) => cmd.applyTranslations(p, result.updates, translationEntries(p, blockDefinitions)));
    setReport({ ok: `${result.updates.length} testi aggiornati da ${file.name}.`, unknown: result.unknown, ignored: result.ignoredColumns });
  };

  let lastGroup = null;
  return (
    <div class="page translations-page">
      <section class="card panel page-section">
        <div class="kicker accent">Traduzioni</div>
        <h2 class="display panel-title">{languageName(source)} → {languageName(target)}</h2>
        <div class="translations-bar">
          {others.length > 1 && (
            <select value={target} onChange={(e) => store.setUi({ lang: e.currentTarget.value })} aria-label="Lingua da tradurre">
              {others.map((l) => <option value={l}>{languageName(l)}</option>)}
            </select>
          )}
          <span class={`chip${missing.length ? ' is-warning' : ' is-ok'}`}>{missing.length ? `${missing.length} testi da tradurre` : 'Tutto tradotto'}</span>
          <label class="check-label"><input type="checkbox" class="check" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.currentTarget.checked)} /> Solo da tradurre</label>
          <span class="spacer" />
          <button type="button" class="btn" onClick={exportCsv}>Esporta CSV…</button>
          <button type="button" class="btn" onClick={importCsv}>Importa CSV…</button>
        </div>
        {report && (
          <div class={`notice ${report.errors ? 'is-error' : 'is-ok'}`} role="status">
            {report.ok && <strong>{report.ok}</strong>}
            {report.errors && <ul>{report.errors.map((e) => <li>{e}</li>)}</ul>}
            {report.unknown?.length > 0 && <p>{report.unknown.length} righe non corrispondono a nessun testo del corso (forse eliminati): ignorate.</p>}
            {report.ignored?.length > 0 && <p>Colonne ignorate: {report.ignored.join(', ')}.</p>}
            <button type="button" class="btn-link" onClick={() => setReport(null)}>Chiudi</button>
          </div>
        )}
        <p class="field-hint">Il CSV ha una riga per testo e una colonna per lingua; la colonna «id» non va modificata. Le celle vuote non cancellano nulla.</p>
      </section>

      <section class="card panel translations-table">
        {shown.length === 0 && <p class="field-hint">Nessun testo da tradurre in {languageName(target)}.</p>}
        {shown.map((entry) => {
          const head = entry.group !== lastGroup;
          lastGroup = entry.group;
          const set = (value) => store.apply((p) => cmd.setTranslation(p, entry.path, target, value), { coalesce: 'tr-' + entry.key });
          const todo = isMissing(entry, target, source);
          return (
            <Fragment key={entry.key}>
              {head && <h3 class="translations-group">{entry.group === 'course' ? 'Corso' : `Lezione ${pad2(lessonNo.get(entry.group))} · ${lessonTitle.get(entry.group)}`}</h3>}
              <div class={`translation-row${todo ? ' is-missing' : ''}`} data-key={entry.key}>
                <div class="translation-label kicker">{entry.label}</div>
                {entry.kind === 'richtext'
                  // Paragrafi come testo semplice: niente HTML del progetto inserito nella pagina.
                  ? <div class="translation-source">{paragraphs(entry.value?.[source]).map((t) => <p>{t}</p>)}</div>
                  : <div class="translation-source">{entry.value?.[source] || <em>(vuoto)</em>}</div>}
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
