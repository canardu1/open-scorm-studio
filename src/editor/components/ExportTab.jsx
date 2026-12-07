/** Scheda Export: SCORM 1.2, SCORM 2004 e HTML. */
import { useState } from 'preact/hooks';

const TARGETS = [
  { id: 'scorm2004', title: 'SCORM 2004', text: '4a edizione. Stato salvato fino a 64.000 caratteri, completamento e superamento separati.' },
  { id: 'scorm12', title: 'SCORM 1.2', text: 'La versione più diffusa. Lo stato salvato resta nei 4.096 caratteri.' },
  { id: 'html', title: 'HTML', text: 'Pacchetto senza LMS, da aprire nel browser. I progressi non vengono registrati.' }
];

export function ExportTab({ runExport, lastExport, busy }) {
  return (
    <div class="page">
      <section class="card panel page-section">
        <div class="kicker accent">Export</div>
        <h2 class="display panel-title">Pacchetto del corso</h2>
        <div class="export-grid">
          {TARGETS.map((t) => (
            <div class="export-tile">
              <h3>{t.title}</h3>
              <p>{t.text}</p>
              <button type="button" class="btn btn-primary" disabled={busy} onClick={() => runExport(t.id)}>Esporta {t.title}</button>
            </div>
          ))}
        </div>
        {lastExport && <ExportResult result={lastExport} />}
        <p class="field-hint">Il test SCORM integrato (un LMS finto con le chiamate in tempo reale) arriva nella fase 4.</p>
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
        <strong>Export non riuscito.</strong>
        {result.validation ? (
          <ul>{result.validation.map((e) => <li>{e}</li>)}</ul>
        ) : (
          <pre>{result.error}</pre>
        )}
        <button type="button" class="btn-link" onClick={() => setOpen(false)}>Chiudi</button>
      </div>
    );
  }
  return (
    <div class="notice is-ok" role="status">
      <strong>Pacchetto creato.</strong> <span class="mono">{result.outputPath}</span>
      <button type="button" class="btn-link" onClick={() => window.rq.reveal(result.outputPath)}>Mostra nel Finder</button>
    </div>
  );
}
