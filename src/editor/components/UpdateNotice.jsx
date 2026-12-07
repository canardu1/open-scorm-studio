/** Avviso di nuova versione (dal controllo all'avvio). L'app non si aggiorna da sola. */
import { useEffect, useState } from 'preact/hooks';

export function UpdateNotice() {
  const [update, setUpdate] = useState(null);
  useEffect(() => window.rq.onUpdate(setUpdate), []);
  if (!update) return null;
  return (
    <div class="update-notice" role="status">
      <span><strong>È disponibile RQ Studio {update.version}.</strong> Scaricala da GitHub e sostituisci l'app nella cartella Applicazioni: i tuoi corsi non cambiano.</span>
      <button type="button" class="btn btn-primary btn-small" onClick={() => window.rq.openRelease(update.url)}>Scarica…</button>
      <button type="button" class="btn btn-small" onClick={() => { window.rq.dismissUpdate(update.version); setUpdate(null); }}>Non ora</button>
    </div>
  );
}
