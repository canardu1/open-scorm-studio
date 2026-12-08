/** Scheda Impostazioni: dati del corso, lingue e regole SCORM. */
import { useState } from 'preact/hooks';
import * as cmd from '../model/commands.js';
import { SCORM_DEFAULTS } from '../../core/format.js';
import { Field } from './fields.jsx';
import { languageName } from './TopBar.jsx';
import { IconClose } from './icons.jsx';
import { _ } from '../../shared/ui-i18n.js';

const COMMON = ['it', 'en', 'de', 'fr', 'es', 'pt', 'ro', 'pl'];

export function SettingsTab({ store, state }) {
  const { course } = state.project;
  const { lang } = state;
  const scorm = { ...SCORM_DEFAULTS, ...course.scorm };
  const [newLang, setNewLang] = useState('');
  const set = (path, value, options = {}) => store.apply((p) => cmd.setCourseField(p, path, value, options), { coalesce: options.coalesce ?? `course:${path.join('.')}:${options.lang || ''}` });
  const setScorm = (name, value) => set(['scorm', name], value, { coalesce: `scorm:${name}` });
  const addLang = (code) => {
    const clean = String(code).trim().toLowerCase();
    if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(clean)) return;
    store.apply((p) => cmd.addLanguage(p, clean));
    setNewLang('');
  };

  const hasFinalTest = state.project.lessons.some((l) => l.blocks.some((b) => b.type === 'final-test'));
  const needsFinalTest = !hasFinalTest && (scorm.completion !== 'all-lessons' || scorm.scoreSource === 'final-test');
  const lessonCount = state.project.lessons.length;
  const sequential = lessonCount > 1 && state.project.lessons.slice(0, -1).every((l) => l.advance === 'after-complete');
  return (
    <div class="page">
      <section class="card panel page-section">
        <div class="kicker accent">{_('Corso')}</div>
        <h2 class="display panel-title">{_('Dati del corso')}</h2>
        <Field label={_('Titolo ({lang})', { lang: lang.toUpperCase() })}>
          <input type="text" value={course.title[lang] || ''} placeholder={course.title[course.defaultLanguage]} onInput={(e) => set(['title'], e.currentTarget.value, { lang })} />
        </Field>
        <Field label={_('Descrizione ({lang})', { lang: lang.toUpperCase() })}>
          <textarea rows={3} value={course.description?.[lang] || ''} onInput={(e) => set(['description'], e.currentTarget.value, { lang })} />
        </Field>
      </section>

      <section class="card panel page-section">
        <div class="kicker accent">{_('Lingue')}</div>
        <h2 class="display panel-title">{_('Un solo pacchetto, più lingue')}</h2>
        <div class="chips">
          {course.languages.map((l) => (
            <span class="chip chip-lg">
              {l.toUpperCase()} · {languageName(l)}
              {l === course.defaultLanguage ? <em> {_('predefinita')}</em> : (
                <button type="button" class="chip-x" title={_('Rimuovi lingua')} onClick={() => store.apply((p) => cmd.removeLanguage(p, l))}><IconClose /></button>
              )}
            </span>
          ))}
        </div>
        <div class="row">
          <select value="" onChange={(e) => addLang(e.currentTarget.value)}>
            <option value="">{_('Aggiungi una lingua…')}</option>
            {COMMON.filter((c) => !course.languages.includes(c)).map((c) => <option value={c}>{c.toUpperCase()} · {languageName(c)}</option>)}
          </select>
          <input type="text" class="input-short" placeholder={_('altro codice')} value={newLang} onInput={(e) => setNewLang(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && addLang(newLang)} />
        </div>
        <div class="grid-2">
          <Field label={_('Lingua predefinita')}>
            <select value={course.defaultLanguage} onChange={(e) => set(['defaultLanguage'], e.currentTarget.value, { coalesce: false })}>
              {course.languages.map((l) => <option value={l}>{languageName(l)}</option>)}
            </select>
          </Field>
          <Field label={_('Se l\'LMS non indica una lingua del corso')}>
            <select value={course.languageSelection || 'ask'} onChange={(e) => set(['languageSelection'], e.currentTarget.value, { coalesce: false })}>
              <option value="ask">{_('Chiedi all\'utente')}</option>
              <option value="default">{_('Usa la lingua predefinita')}</option>
            </select>
          </Field>
        </div>
      </section>

      <section class="card panel page-section">
        <div class="kicker accent">LMS</div>
        <h2 class="display panel-title">{_('Cosa va all\'LMS')}</h2>
        <div class="grid-2">
          <Field label={_('Versione SCORM predefinita')}>
            <select value={scorm.version} onChange={(e) => setScorm('version', e.currentTarget.value)}>
              <option value="2004">{_('SCORM 2004 (4a edizione)')}</option>
              <option value="1.2">SCORM 1.2</option>
            </select>
          </Field>
          <Field label={_('Corso completato quando')}>
            <select value={scorm.completion} onChange={(e) => setScorm('completion', e.currentTarget.value)}>
              <option value="all-lessons">{_('Tutte le lezioni sono completate')}</option>
              <option value="final-test">{_('La verifica finale è superata')}</option>
              <option value="both">{_('Lezioni completate e verifica superata')}</option>
            </select>
          </Field>
          <Field label={_('Soglia di superamento')} hint={_('Percentuale del punteggio')}>
            <input type="number" min="0" max="100" value={scorm.passThreshold} onInput={(e) => {
              const n = Number(e.currentTarget.value);
              if (e.currentTarget.value !== '' && n >= 0 && n <= 100) setScorm('passThreshold', Math.round(n));
            }} />
          </Field>
          <Field label={_('Se non superato invia')} hint={_('Alcuni LMS bloccano i nuovi tentativi dopo «failed»')}>
            <select value={scorm.onFail} onChange={(e) => setScorm('onFail', e.currentTarget.value)}>
              <option value="failed">failed</option>
              <option value="incomplete">incomplete</option>
            </select>
          </Field>
          <Field label={_('Inattività dopo')} hint={_('Minuti senza interazioni: il tempo attivo si ferma')}>
            <input type="number" min="1" max="60" value={scorm.idleMinutes} onInput={(e) => {
              const n = Number(e.currentTarget.value);
              if (n >= 1 && n <= 60) setScorm('idleMinutes', Math.round(n));
            }} />
          </Field>
          <Field label={_('Punteggio inviato all\'LMS')} hint={_('Arrotondato all\'intero; ogni blocco ha il suo peso')}>
            <select value={scorm.scoreSource} onChange={(e) => setScorm('scoreSource', e.currentTarget.value)}>
              <option value="weighted">{_('Media pesata di tutti i blocchi valutati')}</option>
              <option value="final-test">{_('Solo la verifica finale')}</option>
            </select>
          </Field>
          <Field label={_('Salva sull\'LMS ogni')} hint={_('Secondi; si salva anche a ogni risposta e cambio di lezione')}>
            <input type="number" min="10" max="300" value={scorm.commitSeconds} onInput={(e) => {
              const n = Number(e.currentTarget.value);
              if (n >= 10 && n <= 300) setScorm('commitSeconds', Math.round(n));
            }} />
          </Field>
        </div>
        {needsFinalTest && (
          <p class="notice is-warning" role="alert">
            {_('Le regole scelte usano la verifica finale, ma il corso non ne ha una: aggiungi un blocco «Verifica finale» in una lezione.')}
          </p>
        )}
        <h3 class="subhead">{_('Lezioni')}</h3>
        <label class="check-label">
          <input type="checkbox" class="check" checked={sequential} onChange={(e) => store.apply((p) => cmd.setAllAdvance(p, e.currentTarget.checked ? 'after-complete' : 'free'))} />
          {' '}{_('Lezioni in sequenza')}
        </label>
        <p class="field-hint">{_('Ogni lezione va completata (tutti i blocchi e il tempo minimo) prima di passare alla successiva. Puoi anche sceglierlo lezione per lezione, sotto il titolo.')}</p>
        <table class="lesson-rules">
          <thead><tr><th>{_('Lezione')}</th><th>{_('Tempo minimo')}</th><th>{_('Per andare avanti')}</th></tr></thead>
          <tbody>
            {state.project.lessons.map((l, i) => (
              <tr>
                <td>{String(i + 1).padStart(2, '0')} · {l.title[lang] || l.title[course.defaultLanguage] || l.id}</td>
                <td>{l.minTimeSeconds ? _('{n} min', { n: Math.round(l.minTimeSeconds / 60 * 10) / 10 }) : '—'}</td>
                <td>{i === lessonCount - 1 ? '—' : l.advance === 'after-complete' ? _('Dopo il completamento') : _('Subito')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {lessonCount === 0 && <p class="field-hint">{_('Nessuna lezione.')}</p>}
      </section>
    </div>
  );
}
