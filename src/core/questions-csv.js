/**
 * Import di domande da CSV (fogli di calcolo esportati da Excel, Numbers, Google Sheets).
 * Gira anche nel browser: niente Node.
 *
 * Una riga per domanda:  domanda ; tipo ; corrette ; risposta 1 ; risposta 2 ; …
 *   tipo      singola | multipla | vf  (vuoto: singola, oppure multipla se le corrette sono più di una)
 *   corrette  numeri delle risposte corrette, es. "2" oppure "1,3"; per vero/falso "V" o "F"
 * Il separatore (; , oppure tabulazione) si riconosce dalla prima riga. La riga di intestazione
 * è facoltativa. Le virgolette funzionano come in Excel.
 */

import { _ } from '../shared/ui-i18n.js';

const BOM = String.fromCharCode(0xfeff);

/** Divide il testo in righe e celle, rispettando le virgolette. */
export function parseCsv(text, separator) {
  let source = String(text || '');
  if (source.startsWith(BOM)) source = source.slice(1);
  const sep = separator || detectSeparator(source);
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (ch === sep) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && source[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ''));
}

export function detectSeparator(text) {
  const first = String(text || '').split(/\r?\n/).find((line) => line.trim()) || '';
  const outside = first.replace(/"[^"]*"/g, '');
  const counts = { ';': 0, ',': 0, '\t': 0 };
  for (const ch of outside) if (ch in counts) counts[ch] += 1;
  const [best, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return count > 0 ? best : ';';
}

const VARIANTS = {
  singola: 'single', single: 'single', s: 'single',
  multipla: 'multiple', multiple: 'multiple', m: 'multiple',
  vf: 'truefalse', 'v/f': 'truefalse', 'vero/falso': 'truefalse', 'vero-falso': 'truefalse', truefalse: 'truefalse', tf: 'truefalse', 't/f': 'truefalse', 'true/false': 'truefalse'
};
const TRUE_WORDS = ['v', 'vero', 't', 'true', 'si', 'sì', 'y', 'yes'];
const FALSE_WORDS = ['f', 'falso', 'false', 'no', 'n'];

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Converte il CSV in domande pronte per la verifica finale.
 * Restituisce { questions: [{ variant, question, answers: [{ text, correct }] }], errors: [string] }.
 * I testi non sono tradotti: l'editor li assegna alla lingua che si sta modificando.
 */
export function questionsFromCsv(text, { labels = { trueLabel: 'Vero', falseLabel: 'Falso' } } = {}) {
  const rows = parseCsv(text);
  const questions = [];
  const errors = [];
  rows.forEach((cells, index) => {
    const line = index + 1;
    const [question = '', type = '', correctCell = '', ...answers] = cells;
    if (index === 0 && /^(domanda|question)/i.test(question)) return;
    if (!question) {
      errors.push(_('Riga {line}: manca il testo della domanda', { line }));
      return;
    }
    const typeKey = type.toLowerCase().replace(/\s+/g, '');
    if (typeKey && !VARIANTS[typeKey]) {
      errors.push(_('Riga {line}: tipo «{type}» sconosciuto (usa singola, multipla o vf)', { line, type }));
      return;
    }
    let variant = VARIANTS[typeKey];
    const filled = answers.filter((a) => a !== '');
    const word = correctCell.toLowerCase();
    const looksTrueFalse = TRUE_WORDS.includes(word) || FALSE_WORDS.includes(word);
    if (variant === 'truefalse' || (!variant && !filled.length && looksTrueFalse)) {
      if (!looksTrueFalse) {
        errors.push(_('Riga {line}: per vero/falso indica V oppure F nella colonna delle corrette', { line }));
        return;
      }
      const isTrue = TRUE_WORDS.includes(word);
      questions.push({
        variant: 'truefalse',
        question: `<p>${escapeHtml(question)}</p>`,
        answers: [
          { id: 'true', text: labels.trueLabel, correct: isTrue },
          { id: 'false', text: labels.falseLabel, correct: !isTrue }
        ]
      });
      return;
    }
    if (filled.length < 2) {
      errors.push(_('Riga {line}: servono almeno due risposte', { line }));
      return;
    }
    const numbers = correctCell.split(/[\s,|/+]+/).filter(Boolean).map(Number);
    if (!numbers.length || numbers.some((n) => !Number.isInteger(n) || n < 1 || n > filled.length)) {
      errors.push(_('Riga {line}: le risposte corrette vanno indicate con numeri da 1 a {max}', { line, max: filled.length }));
      return;
    }
    const correct = new Set(numbers);
    if (!variant) variant = correct.size > 1 ? 'multiple' : 'single';
    if (variant === 'single' && correct.size > 1) {
      errors.push(_('Riga {line}: risposta singola con più risposte corrette (usa il tipo multipla)', { line }));
      return;
    }
    questions.push({
      variant,
      question: `<p>${escapeHtml(question)}</p>`,
      answers: filled.map((answer, i) => ({ text: answer, correct: correct.has(i + 1) }))
    });
  });
  return { questions, errors };
}
