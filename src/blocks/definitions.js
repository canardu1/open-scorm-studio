/**
 * Registro delle definizioni dei blocchi (schema, completamento, punteggio).
 * È codice senza DOM, usato da editor, export e motore del player.
 *
 * Per aggiungere un tipo di blocco:
 *   1. src/blocks/<tipo>/definition.js  (questo registro)
 *   2. src/blocks/<tipo>/render.js      (src/blocks/renderers.js, player)
 *   3. src/blocks/<tipo>/editor.js      (editor, dalla fase 2)
 * Vedi docs/blocchi.md.
 */

import text from './text/definition.js';
import image from './image/definition.js';
import quiz from './quiz/definition.js';

const REQUIRED = ['type', 'label', 'props', 'isComplete'];

export function createRegistry(definitions) {
  const map = new Map();
  for (const def of definitions) {
    for (const key of REQUIRED) {
      if (!(key in def)) throw new Error(`Blocco "${def.type || '?'}": manca "${key}"`);
    }
    if (def.scored && typeof def.score !== 'function') throw new Error(`Blocco "${def.type}": i blocchi valutati devono avere score()`);
    if (map.has(def.type)) throw new Error(`Blocco "${def.type}" registrato due volte`);
    map.set(def.type, def);
  }
  return {
    get(type) {
      return map.get(type) || null;
    },
    has(type) {
      return map.has(type);
    },
    all() {
      return [...map.values()];
    }
  };
}

export const blockDefinitions = createRegistry([text, image, quiz]);
