/** Scheda Impostazioni: dati del corso, lingue e regole SCORM. */
import { useState } from 'preact/hooks';
import * as cmd from '../model/commands.js';
import { SCORM_DEFAULTS } from '../../core/format.js';
import { Field } from './fields.jsx';
import { languageName } from './TopBar.jsx';
import { IconClose } from './icons.jsx';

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

  return (
    <div class="page">
      <section class="card panel page-section">
        <div class="kicker accent">Corso</div>
        <h2 class="display panel-title">Dati del corso</h2>
        <Field label={`Titolo (${lang.toUpperCase()})`}>
          <input type="text" value={course.title[lang] || ''} placeholder={course.title[course.defaultLanguage]} onInput={(e) => set(['title'], e.currentTarget.value, { lang })} />
        </Field>
        <Field label={`Descrizione (${lang.toUpperCase()})`}>
          <textarea rows={3} value={course.description?.[lang] || ''} onInput={(e) => set(['description'], e.currentTarget.value, { lang })} />
        </Field>
      </section>

      <section class="card panel page-section">
        <div class="kicker accent">Lingue</div>
        <h2 class="display panel-title">Un solo pacchetto, più lingue</h2>
        <div class="chips">
          {course.languages.map((l) => (
            <span class="chip chip-lg">
              {l.toUpperCase()} · {languageName(l)}
              {l === course.defaultLanguage ? <em> predefinita</em> : (
                <button type="button" class="chip-x" title="Rimuovi lingua" onClick={() => store.apply((p) => cmd.removeLanguage(p, l))}><IconClose /></button>
              )}
            </span>
          ))}
        </div>
        <div class="row">
          <select value="" onChange={(e) => addLang(e.currentTarget.value)}>
            <option value="">Aggiungi una lingua…</option>
            {COMMON.filter((c) => !course.languages.includes(c)).map((c) => <option value={c}>{c.toUpperCase()} · {languageName(c)}</option>)}
          </select>
          <input type="text" class="input-short" placeholder="altro codice" value={newLang} onInput={(e) => setNewLang(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && addLang(newLang)} />
        </div>
        <div class="grid-2">
          <Field label="Lingua predefinita">
            <select value={course.defaultLanguage} onChange={(e) => set(['defaultLanguage'], e.currentTarget.value, { coalesce: false })}>
              {course.languages.map((l) => <option value={l}>{languageName(l)}</option>)}
            </select>
          </Field>
          <Field label="Se l'LMS non indica una lingua del corso">
            <select value={course.languageSelection || 'ask'} onChange={(e) => set(['languageSelection'], e.currentTarget.value, { coalesce: false })}>
              <option value="ask">Chiedi all'utente</option>
              <option value="default">Usa la lingua predefinita</option>
            </select>
          </Field>
        </div>
      </section>

      <section class="card panel page-section">
        <div class="kicker accent">LMS</div>
        <h2 class="display panel-title">Cosa va all'LMS</h2>
        <div class="grid-2">
          <Field label="Versione SCORM predefinita">
            <select value={scorm.version} onChange={(e) => setScorm('version', e.currentTarget.value)}>
              <option value="2004">SCORM 2004 (4a edizione)</option>
              <option value="1.2">SCORM 1.2</option>
            </select>
          </Field>
          <Field label="Corso completato quando">
            <select value={scorm.completion} onChange={(e) => setScorm('completion', e.currentTarget.value)}>
              <option value="all-lessons">Tutte le lezioni sono completate</option>
              <option value="final-test" disabled>La verifica finale è superata (fase 3)</option>
              <option value="both" disabled>Entrambe (fase 3)</option>
            </select>
          </Field>
          <Field label="Soglia di superamento" hint="Percentuale del punteggio">
            <input type="number" min="0" max="100" value={scorm.passThreshold} onInput={(e) => {
              const n = Number(e.currentTarget.value);
              if (e.currentTarget.value !== '' && n >= 0 && n <= 100) setScorm('passThreshold', Math.round(n));
            }} />
          </Field>
          <Field label="Se non superato invia" hint="Alcuni LMS bloccano i nuovi tentativi dopo «failed»">
            <select value={scorm.onFail} onChange={(e) => setScorm('onFail', e.currentTarget.value)}>
              <option value="failed">failed</option>
              <option value="incomplete">incomplete</option>
            </select>
          </Field>
          <Field label="Inattività dopo" hint="Minuti senza interazioni: il tempo attivo si ferma">
            <input type="number" min="1" max="60" value={scorm.idleMinutes} onInput={(e) => {
              const n = Number(e.currentTarget.value);
              if (n >= 1 && n <= 60) setScorm('idleMinutes', Math.round(n));
            }} />
          </Field>
          <Field label="Punteggio" hint="Media pesata di tutti i quiz; la verifica finale arriva nella fase 3">
            <select value={scorm.scoreSource} disabled>
              <option value="weighted">Media pesata dei blocchi valutati</option>
            </select>
          </Field>
        </div>
      </section>
    </div>
  );
}
