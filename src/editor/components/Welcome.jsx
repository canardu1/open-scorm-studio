/** Schermata iniziale: nuovo corso, apri, esempio, recenti. */
import { _ } from '../../shared/ui-i18n.js';

export function Welcome({ recent, onNew, onOpen, onExample, error }) {
  return (
    <div class="welcome">
      <div class="welcome-drag" />
      <div class="welcome-inner">
        <div class="kicker accent">SCORM // Editor</div>
        <h1 class="display welcome-title">Open SCORM Studio</h1>
        <p class="welcome-lead">{_('Corsi a blocchi per qualsiasi LMS. Più lingue in un solo pacchetto, tempo di fruizione credibile, progetti versionabili.')}</p>
        <div class="welcome-actions">
          <button type="button" class="btn btn-primary btn-lg" onClick={onNew}>{_('Nuovo corso')}</button>
          <button type="button" class="btn btn-lg" onClick={() => onOpen()}>{_('Apri corso…')}</button>
          <button type="button" class="btn-link" onClick={onExample}>{_('Apri il corso di esempio')}</button>
        </div>
        {error && <div class="notice is-error" role="alert">{error}</div>}
        {recent.length > 0 && (
          <section class="recent">
            <div class="kicker">{_('Recenti')}</div>
            <ul>
              {recent.map((r) => (
                <li>
                  <button type="button" class="recent-item" onClick={() => onOpen(r.dir)}>
                    <span class="recent-title">{r.title}</span>
                    <span class="recent-path mono">{r.dir}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
