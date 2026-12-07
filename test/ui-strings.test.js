/**
 * Interfaccia in inglese: ogni testo passato a _() nel codice deve avere la traduzione,
 * e ogni chiamata deve usare una stringa letterale (altrimenti non si può controllare).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from './helpers.js';
import '../src/shared/strings-en/index.js';
import { hasTranslation, setUiLanguage, _ } from '../src/shared/ui-i18n.js';

async function sources(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await sources(full)));
    else if (/\.(jsx?|cjs)$/.test(entry.name) && !full.includes('strings-en')) out.push(full);
  }
  return out;
}

/** Legge una stringa JS ('…', "…" o `…` senza ${}) a partire da i; restituisce [valore, fine] o null. */
function readLiteral(src, i) {
  const q = src[i];
  if (!["'", '"', '`'].includes(q)) return null;
  let value = '';
  for (let j = i + 1; j < src.length; j++) {
    const c = src[j];
    if (c === '\\') {
      const n = src[j + 1];
      value += n === 'n' ? '\n' : n;
      j += 1;
      continue;
    }
    if (q === '`' && c === '$' && src[j + 1] === '{') return null;
    if (c === q) return [value, j + 1];
    value += c;
  }
  return null;
}

test('ogni testo dell\'interfaccia ha la traduzione inglese', async () => {
  const missing = [];
  const dynamic = [];
  for (const file of await sources(path.join(ROOT, 'src'))) {
    const src = await fs.readFile(file, 'utf8');
    const rel = path.relative(ROOT, file);
    const re = /(?<![\w$.])_\(\s*/g;
    let m;
    while ((m = re.exec(src))) {
      const lit = readLiteral(src, m.index + m[0].length);
      if (!lit) {
        dynamic.push(`${rel}: ${src.slice(m.index, m.index + 60).split('\n')[0]}`);
        continue;
      }
      if (!hasTranslation('en', lit[0])) missing.push(`${rel}: ${JSON.stringify(lit[0])}`);
    }
  }
  assert.deepEqual(dynamic.filter((d) => !/_\(\s*(def|spec|o|opt|option|item|label|text|key|t|m|message|kind)\b/.test(d.split(': ')[1])), [], 'chiamate a _() senza stringa letterale');
  assert.deepEqual(missing, [], 'testi senza traduzione inglese');
});

test('variabili nei testi tradotti', () => {
  setUiLanguage('en');
  try {
    assert.equal(_('{n} da tradurre', { n: 3 }), '3 to translate');
  } finally {
    setUiLanguage('it');
  }
});

test('etichette dei blocchi tradotte (nomi, proprietà, opzioni, suggerimenti)', async () => {
  const { blockDefinitions } = await import('../src/blocks/definitions.js');
  const missing = [];
  const check = (text, where) => {
    if (typeof text === 'string' && text && !hasTranslation('en', text)) missing.push(`${where}: ${JSON.stringify(text)}`);
  };
  const walk = (props, where) => {
    for (const [name, spec] of Object.entries(props || {})) {
      check(spec.label, `${where}.${name}.label`);
      check(spec.hint, `${where}.${name}.hint`);
      for (const [value, label] of Object.entries(spec.options || {})) check(label, `${where}.${name}.options.${value}`);
      if (spec.item) walk(spec.item, `${where}.${name}[]`);
    }
  };
  for (const def of blockDefinitions.all()) {
    check(def.label, def.type);
    check(def.description, def.type + '.description');
    walk(def.props, def.type);
  }
  assert.deepEqual(missing, []);
});
