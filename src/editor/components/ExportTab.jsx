/** Scheda Export: SCORM 1.2, SCORM 2004 e HTML. */
import { useState } from 'preact/hooks';
import { _ } from '../../shared/ui-i18n.js';

const TARGETS = [
  { id: 'scorm2004', title: 'SCORM 2004', text: '4a edizione. Stato salvato fino a 64.000 caratteri, completamento e superamento separati.' },
  { id: 'scorm12', title: 'SCORM 1.2', text: 'La versione più diffusa. Lo stato salvato resta nei 4.096 caratteri.' },
  { id: 'html', title: 'HTML', text: 'Pacchetto senza LMS, da aprire nel browser anche offline. I progressi restano salvati nel browser di chi segue il corso.' }
];

export function ExportTab({ runExport, lastExport, busy, onTest }) {
  return (
    <div class="page">
      <section class="card panel page-section">
        <div class="kicker accent">{_('Export')}</div>
        <h2 class="display panel-title">{_('Pacchetto del corso')}</h2>
        <div class="export-grid">
          {TARGETS.map((t) => (
            <div class="export-tile">
              <h3>{t.title}</h3>
              <p>{_(t.text)}</p>
              <button type="button" class="btn btn-primary" disabled={busy} onClick={() => runExport(t.id)}>{_('Esporta {format}', { format: t.title })}</button>
            </div>
          ))}
        </div>
        {lastExport && <ExportResult result={lastExport} />}
      </section>
      <section class="card panel page-section">
        <div class="kicker accent">{_('Test SCORM')}</div>
        <h2 class="display panel-title">{_('Prova con un LMS finto')}</h2>
        <p>{_('Apre il corso come lo vedrà l\'LMS, con le regole di sblocco vere, e mostra in tempo reale ogni chiamata SCORM: stato, punteggio, interactions, stato salvato. «Esci e riprendi» simula un utente che chiude il corso e torna più tardi.')}</p>
        <button type="button" class="btn btn-primary" onClick={onTest}>{_('Avvia il test SCORM')}</button>
        <p class="field-hint">{_('Utile prima di caricare il pacchetto: un LMS vero può comunque comportarsi in modo diverso.')}</p>
      </section>
    </div>
  );
}

export function ExportResult({ result }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  if (result.error) {
    return (
      <div class="notice is-error" role="alert">
        <strong>{_('Export non riuscito.')}</strong>
        {result.validation ? (
          <ul>{result.validation.map((e) => <li>{e}</li>)}</ul>
        ) : (
          <pre>{result.error}</pre>
        )}
        <button type="button" class="btn-link" onClick={() => setOpen(false)}>{_('Chiudi')}</button>
      </div>
    );
  }
  return (
    <div class="notice is-ok" role="status">
      <strong>{_('Pacchetto creato.')}</strong> <span class="mono">{result.outputPath}</span>
      <button type="button" class="btn-link" onClick={() => window.rq.reveal(result.outputPath)}>{_('Mostra nel Finder')}</button>
    </div>
  );
}
