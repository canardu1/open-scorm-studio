/*
 * Open SCORM Studio player. Copyright (C) 2026 canardu1.
 * Parte di Open SCORM Studio, distribuito con licenza GPLv3. Copiato in un pacchetto
 * generato dall'app, questo file può essere distribuito alle condizioni scelte
 * dall'autore del corso secondo la Output Exception (RUNTIME-LICENSE.txt).
 * Conserva questa nota.
 */

/**
 * Export HTML senza LMS: una piccola API con la forma di SCORM 2004 che salva stato,
 * posizione e stati nel localStorage del browser. Il runtime la usa come un LMS vero.
 * Le interactions non servono a nessuno qui e non vengono conservate.
 */
const KEEP = ['cmi.suspend_data', 'cmi.location', 'cmi.completion_status', 'cmi.success_status', 'cmi.score.raw', 'cmi.learner_preference.language'];

export function storageKey(courseId) {
  return 'oss-course:' + courseId;
}

function safeStorage(win) {
  try {
    const s = win.localStorage;
    const probe = '__rq_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch (_) {
    return null; // navigazione privata o storage disattivato
  }
}

export function createLocalLms(win, courseId) {
  const storage = safeStorage(win);
  if (!storage) return null;
  const key = storageKey(courseId);
  let data = {};
  try {
    data = JSON.parse(storage.getItem(key) || '{}') || {};
  } catch (_) {
    data = {};
  }
  const save = () => {
    const keep = {};
    for (const k of KEEP) if (data[k] != null) keep[k] = data[k];
    try {
      storage.setItem(key, JSON.stringify(keep));
      return 'true';
    } catch (_) {
      return 'false'; // spazio esaurito
    }
  };
  data['cmi.entry'] = data['cmi.suspend_data'] ? 'resume' : 'ab-initio';
  return {
    Initialize: () => 'true',
    Terminate: () => save(),
    Commit: () => save(),
    GetValue: (element) => (element === 'cmi.interactions._count' ? '0' : String(data[element] ?? '')),
    SetValue: (element, value) => {
      if (!/^cmi\.interactions\./.test(element)) data[element] = String(value);
      return 'true';
    },
    GetLastError: () => '0',
    GetErrorString: () => '',
    GetDiagnostic: () => '',
    /** Cancella i progressi salvati (pulsante «Ricomincia»). */
    reset: () => {
      data = {};
      try {
        storage.removeItem(key);
      } catch (_) { /* niente da fare */ }
    }
  };
}
