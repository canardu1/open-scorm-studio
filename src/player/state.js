/**
 * Stato del corso salvato in cmi.suspend_data.
 *
 * In memoria:
 *   { lang, current, open, active,
 *     lessons: { [lessonId]: { active, done } },
 *     blocks:  { [blockId]: { viewed, selected, attempts, correct, ... } } }
 *
 * Sul filo: JSON con chiavi corte, compresso con LZW se conviene. Se il risultato
 * supera il limite dell'LMS (4.096 caratteri in SCORM 1.2) si rinuncia per gradi
 * ai dettagli meno importanti invece di perdere tutto.
 */

import { compress, decompress } from './compress.js';

export const SUSPEND_LIMITS = { '1.2': 4096, '2004': 64000 };
const FORMAT = 1;
const COMPRESSED_PREFIX = '~';

const SHORT_KEYS = {
  viewed: 'v',
  selected: 's',
  attempts: 'n',
  correct: 'k',
  opened: 'o',
  ended: 'e',
  position: 'p',
  completed: 'd',
  fraction: 'r',
  results: 'x',
  set: 'q',
  draw: 'w',
  running: 'u'
};
const LONG_KEYS = Object.fromEntries(Object.entries(SHORT_KEYS).map(([a, b]) => [b, a]));

export function emptyState() {
  return { lang: null, current: null, open: 0, active: 0, lessons: {}, blocks: {} };
}

function packBlock(state) {
  const out = {};
  for (const [key, value] of Object.entries(state || {})) {
    if (value === undefined || value === null || value === false) continue;
    const short = SHORT_KEYS[key] || key;
    out[short] = value === true ? 1 : value;
  }
  return out;
}

function unpackBlock(packed) {
  const out = {};
  for (const [key, value] of Object.entries(packed || {})) {
    const long = LONG_KEYS[key] || key;
    out[long] = value === 1 && ['viewed', 'correct', 'ended', 'completed', 'running'].includes(long) ? true : value;
  }
  return out;
}

function pack(state, level, droppable) {
  const data = { f: FORMAT, l: state.lang, c: state.current, a: Math.round(state.active || 0), L: {}, B: {} };
  if (level < 1) data.o = Math.round(state.open || 0);
  for (const [id, lesson] of Object.entries(state.lessons || {})) {
    data.L[id] = lesson.done ? [Math.round(lesson.active || 0), 1] : [Math.round(lesson.active || 0)];
  }
  for (const [id, block] of Object.entries(state.blocks || {})) {
    let packed = packBlock(block);
    if (level >= 1) delete packed.s;
    if (level >= 1) delete packed.p;
    if (level >= 2 && droppable(id)) continue;
    if (Object.keys(packed).length) data.B[id] = packed;
  }
  return JSON.stringify(data);
}

/**
 * Serializza lo stato. `droppable(blockId)` dice se lo stato di un blocco si può
 * perdere al livello 2 (blocchi non valutati di lezioni già completate).
 * Restituisce { data, level, fits }.
 */
export function encodeState(state, { limit = 64000, droppable = () => false } = {}) {
  let best = null;
  for (let level = 0; level <= 2; level += 1) {
    const json = pack(state, level, droppable);
    const packed = COMPRESSED_PREFIX + compress(json);
    const data = packed.length < json.length ? packed : json;
    best = { data, level, fits: data.length <= limit };
    if (best.fits) return best;
  }
  return best;
}

export function decodeState(raw) {
  if (!raw) return emptyState();
  let json = raw;
  try {
    if (raw[0] === COMPRESSED_PREFIX) json = decompress(raw.slice(1));
    const data = JSON.parse(json);
    if (!data || data.f !== FORMAT) return emptyState();
    const state = emptyState();
    state.lang = data.l || null;
    state.current = data.c || null;
    state.active = data.a || 0;
    state.open = data.o || 0;
    for (const [id, [active, done]] of Object.entries(data.L || {})) {
      state.lessons[id] = { active: active || 0, done: done === 1 };
    }
    for (const [id, packed] of Object.entries(data.B || {})) state.blocks[id] = unpackBlock(packed);
    return state;
  } catch (_) {
    return emptyState();
  }
}
