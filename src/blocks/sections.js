/**
 * Regola comune ad Accordion, Tab e Flashcard: il blocco è completato quando è visto,
 * oppure (con requireAll) quando ogni elemento è stato aperto, visto o girato.
 * Stato nel player: { viewed, opened: [itemId] }
 */
export function allOpened(items, state) {
  const opened = new Set(state?.opened || []);
  return (items || []).every((item) => opened.has(item.id));
}

export function sectionsComplete(listName) {
  return (block, state) => (block.requireAll ? allOpened(block[listName], state) : Boolean(state?.viewed));
}

export function withOpened(state, id) {
  const opened = state?.opened || [];
  return opened.includes(id) ? null : { opened: opened.concat(id) };
}

export const requireAllProp = (label) => ({ kind: 'boolean', default: false, label });
