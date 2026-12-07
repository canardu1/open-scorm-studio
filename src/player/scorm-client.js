/**
 * Client SCORM 1.2 e 2004: trova l'API dell'LMS, traduce i nomi dei campi tra le
 * due versioni e formatta tempi, punteggi e interactions.
 * Derivato dal client di SCORM Random Question Studio.
 */

export function findApi(win, version) {
  const name = version === '2004' ? 'API_1484_11' : 'API';
  const seen = new Set();
  const scan = (w, depth) => {
    if (!w || depth > 12 || seen.has(w)) return null;
    seen.add(w);
    try {
      if (w[name]) return w[name];
    } catch (_) { /* finestra di un altro dominio */ }
    try {
      if (w.parent && w.parent !== w) {
        const found = scan(w.parent, depth + 1);
        if (found) return found;
      }
    } catch (_) { /* finestra di un altro dominio */ }
    try {
      if (w.opener && w.opener !== w) {
        const found = scan(w.opener, depth + 1);
        if (found) return found;
      }
    } catch (_) { /* finestra di un altro dominio */ }
    return null;
  };
  return scan(win, 0);
}

const pad = (n, size = 2) => String(n).padStart(size, '0');

/** Durata SCORM 1.2: HHHH:MM:SS */
export function formatTime12(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${pad(Math.min(9999, Math.floor(s / 3600)), 4)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

/** Durata SCORM 2004: ISO 8601, es. PT1H5M30S */
export function formatTime2004(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `PT${Math.floor(s / 3600)}H${Math.floor((s % 3600) / 60)}M${s % 60}S`;
}

function clockTime(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function timestamp(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${clockTime(date)}`;
}

/** Identificatori: niente spazi, al massimo 250 caratteri. */
export function scormId(value) {
  return String(value || 'id').replace(/[^A-Za-z0-9_.:-]/g, '_').slice(0, 250);
}

/** Risposte di una interaction nel formato della versione SCORM. */
export function formatResponse(interaction, ids, version) {
  if (interaction.type === 'numeric') return ids.length ? String(Number(ids[0]) || 0) : '';
  if (interaction.type === 'true-false') {
    const first = ids[0];
    const isTrue = first === 'true' || (first !== 'false' && interaction.answers.indexOf(first) === 0);
    if (version === '2004') return isTrue ? 'true' : 'false';
    return isTrue ? 't' : 'f';
  }
  if (version === '2004') return ids.map(scormId).join('[,]');
  // SCORM 1.2: risposte a scelta come lettere a-z, nell'ordine delle risposte nell'editor
  return ids
    .map((id) => interaction.answers.indexOf(id))
    .filter((i) => i >= 0)
    .map((i) => String.fromCharCode(97 + i))
    .join(',');
}

/** Esito di una interaction: correct, neutral oppure incorrect (wrong in SCORM 1.2). */
export function resultValue(result, version) {
  if (result === 'correct' || result === 'neutral') return result;
  return version === '2004' ? 'incorrect' : 'wrong';
}

export function createScormClient({ version, api, now = () => new Date() }) {
  const is2004 = version === '2004';
  let initialized = false;
  let terminated = false;

  const call = (method12, method2004, args = []) => {
    if (!api) return '';
    const fn = api[is2004 ? method2004 : method12];
    if (typeof fn !== 'function') return '';
    try {
      const result = fn.apply(api, args);
      return result == null ? '' : String(result);
    } catch (_) {
      return 'false';
    }
  };

  const client = {
    version,
    available: Boolean(api),
    get initialized() {
      return initialized;
    },
    log: [],

    initialize() {
      if (!api || initialized || terminated) return initialized;
      initialized = call('LMSInitialize', 'Initialize', ['']) === 'true';
      return initialized;
    },
    get(element) {
      if (!initialized) return '';
      return call('LMSGetValue', 'GetValue', [element]);
    },
    set(element, value) {
      if (!initialized) return false;
      const ok = call('LMSSetValue', 'SetValue', [element, String(value)]) === 'true';
      if (!ok) client.log.push({ element, value: String(value), error: client.lastError() });
      return ok;
    },
    commit() {
      if (!initialized) return false;
      return call('LMSCommit', 'Commit', ['']) === 'true';
    },
    terminate() {
      if (!initialized) return false;
      const ok = call('LMSFinish', 'Terminate', ['']) === 'true';
      initialized = false;
      terminated = true;
      return ok;
    },
    lastError() {
      return call('LMSGetLastError', 'GetLastError');
    },

    getLanguage() {
      return client.get(is2004 ? 'cmi.learner_preference.language' : 'cmi.student_preference.language');
    },
    getLearnerName() {
      return client.get(is2004 ? 'cmi.learner_name' : 'cmi.core.student_name');
    },
    getEntry() {
      return client.get(is2004 ? 'cmi.entry' : 'cmi.core.entry');
    },
    getSuspendData() {
      return client.get('cmi.suspend_data');
    },
    setSuspendData(data) {
      return client.set('cmi.suspend_data', data);
    },
    getLocation() {
      return client.get(is2004 ? 'cmi.location' : 'cmi.core.lesson_location');
    },
    setLocation(value) {
      return client.set(is2004 ? 'cmi.location' : 'cmi.core.lesson_location', value);
    },
    setSessionTime(seconds) {
      return is2004
        ? client.set('cmi.session_time', formatTime2004(seconds))
        : client.set('cmi.core.session_time', formatTime12(seconds));
    },
    setExit(suspend) {
      return client.set(is2004 ? 'cmi.exit' : 'cmi.core.exit', suspend ? 'suspend' : (is2004 ? 'normal' : ''));
    },

    /** status: { lessonStatus12, completion, success } già calcolati dal runtime */
    setStatus({ lessonStatus12, completion, success }) {
      if (is2004) {
        client.set('cmi.completion_status', completion);
        client.set('cmi.success_status', success);
      } else {
        client.set('cmi.core.lesson_status', lessonStatus12);
      }
    },

    /** score: intero 0-100, oppure null per non inviare nulla */
    setScore(score) {
      if (score == null) return;
      const raw = Math.max(0, Math.min(100, Math.round(score)));
      if (is2004) {
        client.set('cmi.score.min', 0);
        client.set('cmi.score.max', 100);
        client.set('cmi.score.raw', raw);
        client.set('cmi.score.scaled', (raw / 100).toFixed(2).replace(/\.?0+$/, '') || '0');
      } else {
        client.set('cmi.core.score.min', 0);
        client.set('cmi.core.score.max', 100);
        client.set('cmi.core.score.raw', raw);
      }
    },

    /** Aggiunge una interaction in coda (una per tentativo, come un registro). */
    addInteraction(interaction) {
      const count = parseInt(client.get('cmi.interactions._count'), 10);
      const n = Number.isFinite(count) ? count : 0;
      const p = `cmi.interactions.${n}.`;
      const date = now();
      client.set(p + 'id', scormId(interaction.id));
      client.set(p + 'type', interaction.type);
      if (is2004) {
        client.set(p + 'timestamp', timestamp(date));
        client.set(p + 'weighting', interaction.weight ?? 1);
        client.set(p + 'learner_response', formatResponse(interaction, interaction.response, '2004'));
        if (interaction.correctResponse.length) client.set(p + 'correct_responses.0.pattern', formatResponse(interaction, interaction.correctResponse, '2004'));
        client.set(p + 'result', resultValue(interaction.result, '2004'));
        if (interaction.description) client.set(p + 'description', String(interaction.description).slice(0, 250));
      } else {
        client.set(p + 'time', clockTime(date));
        client.set(p + 'weighting', interaction.weight ?? 1);
        client.set(p + 'student_response', formatResponse(interaction, interaction.response, '1.2'));
        if (interaction.correctResponse.length) client.set(p + 'correct_responses.0.pattern', formatResponse(interaction, interaction.correctResponse, '1.2'));
        client.set(p + 'result', resultValue(interaction.result, '1.2'));
      }
      return n;
    }
  };
  return client;
}
