/**
 * LMS finto per SCORM 1.2 e 2004. Registra ogni chiamata e controlla i valori più
 * comuni (stati, punteggi, formati dei tempi, limite di suspend_data).
 * Usato dai test automatici e, dalla fase 4, dal "Test SCORM integrato" nell'app.
 */

const STATUS_12 = ['passed', 'completed', 'failed', 'incomplete', 'browsed', 'not attempted'];
const COMPLETION_2004 = ['completed', 'incomplete', 'not attempted', 'unknown'];
const SUCCESS_2004 = ['passed', 'failed', 'unknown'];

const ERRORS_12 = { 0: 'No error', 101: 'General exception', 201: 'Invalid argument error', 301: 'Not initialized', 401: 'Not implemented error', 405: 'Incorrect Data Type' };
const ERRORS_2004 = { 0: 'No error', 103: 'Already Initialized', 112: 'Termination Before Initialization', 113: 'Termination After Termination', 122: 'Retrieve Data Before Initialization', 132: 'Store Data Before Initialization', 351: 'General Set Failure', 406: 'Data Model Element Type Mismatch', 407: 'Data Model Element Value Out Of Range' };

export function createFakeLms(version, { data = {}, now = () => Date.now(), onCall = null } = {}) {
  const is2004 = version === '2004';
  const store = { ...data };
  const calls = [];
  let state = 'new';
  let lastError = 0;
  let commits = 0;

  const suspendLimit = is2004 ? 64000 : 4096;
  if (!is2004) {
    store['cmi.core.lesson_status'] ??= 'not attempted';
    store['cmi.core.entry'] ??= store['cmi.suspend_data'] ? 'resume' : 'ab-initio';
  } else {
    store['cmi.completion_status'] ??= 'not attempted';
    store['cmi.success_status'] ??= 'unknown';
    store['cmi.entry'] ??= store['cmi.suspend_data'] ? 'resume' : 'ab-initio';
  }

  const fail = (code) => {
    lastError = code;
    return 'false';
  };

  const interactionCount = () => {
    let max = -1;
    for (const key of Object.keys(store)) {
      const m = /^cmi\.interactions\.(\d+)\./.exec(key);
      if (m) max = Math.max(max, Number(m[1]));
    }
    return max + 1;
  };

  function validate(element, value) {
    if (element === 'cmi.suspend_data' && value.length > suspendLimit) return is2004 ? 407 : 405;
    if (element === 'cmi.core.lesson_status' && !STATUS_12.includes(value)) return 405;
    if (element === 'cmi.completion_status' && !COMPLETION_2004.includes(value)) return 406;
    if (element === 'cmi.success_status' && !SUCCESS_2004.includes(value)) return 406;
    if (element === 'cmi.core.session_time' && !/^\d{2,4}:\d{2}:\d{2}(\.\d{1,2})?$/.test(value)) return 405;
    if (element === 'cmi.session_time' && !/^P(?:\d+Y)?(?:\d+M)?(?:\d+D)?(?:T(?:\d+H)?(?:\d+M)?(?:\d+(?:\.\d+)?S)?)?$/.test(value)) return 406;
    if (/score\.(raw|min|max)$/.test(element)) {
      const n = Number(value);
      if (value === '' || !Number.isFinite(n)) return is2004 ? 406 : 405;
      if (!is2004 && (n < 0 || n > 100)) return 405;
    }
    if (element === 'cmi.score.scaled') {
      const n = Number(value);
      if (!Number.isFinite(n) || n < -1 || n > 1) return 407;
    }
    const m = /^cmi\.interactions\.(\d+)\./.exec(element);
    if (m && Number(m[1]) > interactionCount()) return is2004 ? 351 : 201;
    if (/^cmi\.interactions\.\d+\.result$/.test(element)) {
      const allowed = is2004 ? ['correct', 'incorrect', 'unanticipated', 'neutral'] : ['correct', 'wrong', 'unanticipated', 'neutral'];
      if (!allowed.includes(value) && !Number.isFinite(Number(value))) return is2004 ? 406 : 405;
    }
    return 0;
  }

  function record(method, args, result) {
    const call = { method, args, result, error: lastError, at: now() };
    calls.push(call);
    if (onCall) onCall(call);
    return result;
  }

  const impl = {
    initialize() {
      if (state === 'running') return fail(is2004 ? 103 : 101);
      if (state === 'terminated') return fail(is2004 ? 104 : 101);
      state = 'running';
      lastError = 0;
      return 'true';
    },
    terminate() {
      if (state !== 'running') return fail(is2004 ? (state === 'new' ? 112 : 113) : 301);
      commits += 1;
      state = 'terminated';
      lastError = 0;
      return 'true';
    },
    getValue(element) {
      if (state !== 'running') {
        fail(is2004 ? 122 : 301);
        return '';
      }
      lastError = 0;
      if (element === 'cmi.interactions._count') return String(interactionCount());
      return store[element] ?? '';
    },
    setValue(element, value) {
      if (state !== 'running') return fail(is2004 ? 132 : 301);
      const v = String(value);
      const error = validate(element, v);
      if (error) return fail(error);
      store[element] = v;
      lastError = 0;
      return 'true';
    },
    commit() {
      if (state !== 'running') return fail(is2004 ? 142 : 301);
      commits += 1;
      lastError = 0;
      return 'true';
    },
    getLastError() {
      return String(lastError);
    },
    getErrorString(code) {
      return (is2004 ? ERRORS_2004 : ERRORS_12)[code] || '';
    },
    getDiagnostic(code) {
      return (is2004 ? ERRORS_2004 : ERRORS_12)[code ?? lastError] || '';
    }
  };

  const wrap = (method, fn) => (...args) => record(method, args, fn(...args));
  const api = is2004
    ? {
        Initialize: wrap('Initialize', impl.initialize),
        Terminate: wrap('Terminate', impl.terminate),
        GetValue: wrap('GetValue', impl.getValue),
        SetValue: wrap('SetValue', impl.setValue),
        Commit: wrap('Commit', impl.commit),
        GetLastError: wrap('GetLastError', impl.getLastError),
        GetErrorString: wrap('GetErrorString', impl.getErrorString),
        GetDiagnostic: wrap('GetDiagnostic', impl.getDiagnostic)
      }
    : {
        LMSInitialize: wrap('LMSInitialize', impl.initialize),
        LMSFinish: wrap('LMSFinish', impl.terminate),
        LMSGetValue: wrap('LMSGetValue', impl.getValue),
        LMSSetValue: wrap('LMSSetValue', impl.setValue),
        LMSCommit: wrap('LMSCommit', impl.commit),
        LMSGetLastError: wrap('LMSGetLastError', impl.getLastError),
        LMSGetErrorString: wrap('LMSGetErrorString', impl.getErrorString),
        LMSGetDiagnostic: wrap('LMSGetDiagnostic', impl.getDiagnostic)
      };

  return {
    version,
    api,
    data: store,
    calls,
    get state() {
      return state;
    },
    get commits() {
      return commits;
    },
    /** Errori restituiti dalle SetValue: utile per mostrare all'autore cosa l'LMS ha rifiutato. */
    failedSets() {
      return calls.filter((c) => /SetValue$/.test(c.method) && c.result === 'false');
    },
    /** Installa l'API su una finestra, come farebbe un LMS. */
    install(win) {
      win[is2004 ? 'API_1484_11' : 'API'] = api;
      return this;
    },
    /** Dati per un nuovo tentativo dello stesso utente (ripresa dallo stato salvato). */
    resumeData() {
      const keep = {};
      for (const key of Object.keys(store)) {
        if (key === 'cmi.suspend_data' || /status|location|score|language|learner_name|student_name/.test(key)) keep[key] = store[key];
      }
      return keep;
    }
  };
}
