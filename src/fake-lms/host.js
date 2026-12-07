/**
 * Pagina del «Test SCORM» nell'editor: installa l'LMS finto e apre il player in un iframe
 * dello stesso indirizzo, così il player trova l'API come in un LMS vero. Ogni chiamata
 * arriva all'editor con postMessage.
 */
import { createFakeLms } from './fake-lms.js';

const version = new URLSearchParams(location.search).get('v') === '1.2' ? '1.2' : '2004';
const frame = document.getElementById('player');
let lms = null;
let session = 0;

function post(message) {
  parent.postMessage({ rq: 'lms-test', session, ...message }, '*');
}

function start(data = {}) {
  session += 1;
  lms = createFakeLms(version, {
    data,
    onCall: (call) => post({ type: 'call', call, data: { ...lms.data }, failed: lms.failedSets().length })
  });
  delete window.API;
  delete window.API_1484_11;
  lms.install(window);
  post({ type: 'start', version, resumed: Boolean(data['cmi.suspend_data']) });
  frame.src = 'player.html?s=' + session;
}

window.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.rq !== 'lms-test-command') return;
  // Il player chiude la sessione (Terminate) quando la sua pagina viene scaricata.
  const restart = (data) => {
    frame.src = 'about:blank';
    setTimeout(() => start(data), 150);
  };
  if (msg.command === 'resume') restart(lms ? lms.resumeData() : {});
  if (msg.command === 'reset') restart({});
});

start();
