/**
 * Test SCORM integrato: il corso come nel pacchetto, con l'LMS finto. Le chiamate del player
 * arrivano qui in tempo reale; si può chiudere e riprendere la sessione come farebbe un utente.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { _ } from '../../shared/ui-i18n.js';

const MAX_CALLS = 400;
const SUMMARY = {
  '1.2': [['Stato', 'cmi.core.lesson_status'], ['Punteggio', 'cmi.core.score.raw'], ['Posizione', 'cmi.core.lesson_location'], ['Uscita', 'cmi.core.exit']],
  2004: [['Completamento', 'cmi.completion_status'], ['Superamento', 'cmi.success_status'], ['Punteggio', 'cmi.score.raw'], ['Posizione', 'cmi.location'], ['Uscita', 'cmi.exit']]
};

const short = (v, n = 90) => {
  const s = String(v ?? '');
  return s.length > n ? _('{text}… ({n} caratteri)', { text: s.slice(0, n), n: s.length }) : s;
};

export function LmsTest({ windowKey, onClose }) {
  const [version, setVersion] = useState('2004');
  const [calls, setCalls] = useState([]);
  const [data, setData] = useState({});
  const [failed, setFailed] = useState(0);
  const [sessions, setSessions] = useState([]);
  const [onlyWrites, setOnlyWrites] = useState(true);
  const frame = useRef(null);

  useEffect(() => {
    const onMessage = (event) => {
      const msg = event.data || {};
      if (msg.rq !== 'lms-test' || event.source !== frame.current?.contentWindow) return;
      if (msg.type === 'start') {
        setSessions((s) => [...s, { n: msg.session, resumed: msg.resumed }]);
        setCalls((c) => [{ session: msg.session, method: msg.resumed ? _('— nuova sessione (ripresa)') : _('— nuova sessione'), args: [], result: '', marker: true }, ...c].slice(0, MAX_CALLS));
        setFailed(0);
      }
      if (msg.type === 'call') {
        setCalls((c) => [{ ...msg.call, session: msg.session }, ...c].slice(0, MAX_CALLS));
        setData(msg.data);
        setFailed(msg.failed);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const switchVersion = (v) => {
    setVersion(v);
    setCalls([]);
    setData({});
    setSessions([]);
  };
  const command = (name) => frame.current?.contentWindow?.postMessage({ rq: 'lms-test-command', command: name }, '*');
  const shown = onlyWrites ? calls.filter((c) => c.marker || !/GetValue|GetLastError|GetErrorString|GetDiagnostic/.test(c.method)) : calls;
  const interactions = Object.keys(data).filter((k) => /^cmi\.interactions\.\d+\.id$/.test(k)).length;
  const suspend = data['cmi.suspend_data'] || '';

  return (
    <div class="overlay lms-test" role="dialog" aria-modal="true" aria-label={_('Test SCORM')}>
      <div class="overlay-bar">
        <span class="kicker accent">{_('Test SCORM // LMS finto')}</span>
        <div class="segmented" role="tablist">
          {['2004', '1.2'].map((v) => (
            <button type="button" role="tab" aria-selected={version === v} class={version === v ? 'is-active' : ''} onClick={() => switchVersion(v)}>SCORM {v}</button>
          ))}
        </div>
        <span class="spacer" />
        <button type="button" class="btn" onClick={() => command('resume')} title={_('Chiude la sessione e la riapre con i dati salvati, come un utente che torna al corso')}>{_('Esci e riprendi')}</button>
        <button type="button" class="btn" onClick={() => command('reset')}>{_('Ricomincia da zero')}</button>
        <button type="button" class="btn" onClick={onClose}>{_('Chiudi (Esc)')}</button>
      </div>
      <div class="lms-test-body">
        <div class="player-frame is-large">
          <iframe ref={frame} key={version} src={`rq://${windowKey}/${version === '1.2' ? 'lms12' : 'lms2004'}/index.html?v=${version}`} title={_('Corso con LMS finto')} />
        </div>
        <aside class="card panel lms-panel">
          <div class="lms-summary">
            {SUMMARY[version].map(([label, key]) => (
              <div><span class="kicker">{_(label)}</span><strong>{data[key] || '—'}</strong></div>
            ))}
            <div><span class="kicker">{_('Interactions')}</span><strong>{interactions}</strong></div>
            <div><span class="kicker">{_('Stato salvato')}</span><strong>{suspend.length} / {version === '2004' ? '64.000' : '4.096'}</strong></div>
            <div><span class="kicker">{_('Sessione')}</span><strong>{sessions.length || '—'}</strong></div>
          </div>
          {failed > 0 && <div class="notice is-error" role="alert">{_('L\'LMS ha rifiutato {n} valori: sono evidenziati in rosso qui sotto.', { n: failed })}</div>}
          <div class="lms-calls-head">
            <span class="kicker" title={_('Le più recenti in alto')}>{_('Chiamate SCORM')}</span>
            <label class="check-label"><input type="checkbox" class="check" checked={onlyWrites} onChange={(e) => setOnlyWrites(e.currentTarget.checked)} /> {_('Nascondi le letture')}</label>
          </div>
          <ol class="lms-calls">
            {shown.map((c) => (
              <li class={c.marker ? 'is-marker' : c.result === 'false' ? 'is-error' : ''}>
                <span class="mono lms-method">{c.method}</span>
                {c.args?.length > 0 && <span class="mono lms-args">{c.args.map((a) => short(a)).join(' = ')}</span>}
                {!c.marker && <span class="mono lms-result">{c.result === '' ? '' : '→ ' + short(c.result, 40)}{c.result === 'false' ? _(' (errore {code})', { code: c.error }) : ''}</span>}
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}
