/** Avviso di nuova versione (dal controllo all'avvio). L'app non si aggiorna da sola. */
import { useEffect, useState } from 'preact/hooks';
import { _ } from '../../shared/ui-i18n.js';

export function UpdateNotice() {
  const [update, setUpdate] = useState(null);
  useEffect(() => window.rq.onUpdate(setUpdate), []);
  if (!update) return null;
  return (
    <div class="update-notice" role="status">
      <span><strong>{_('È disponibile Open SCORM Studio {version}.', { version: update.version })}</strong> {_('Scaricala da GitHub e sostituisci l\'app nella cartella Applicazioni: i tuoi corsi non cambiano.')}</span>
      <button type="button" class="btn btn-primary btn-small" onClick={() => window.rq.openRelease(update.url)}>{_('Scarica…')}</button>
      <button type="button" class="btn btn-small" onClick={() => { window.rq.dismissUpdate(update.version); setUpdate(null); }}>{_('Non ora')}</button>
    </div>
  );
}
