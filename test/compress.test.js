import test from 'node:test';
import assert from 'node:assert/strict';
import { compress, decompress } from '../src/player/compress.js';

test('compressione: andata e ritorno su testi vari', () => {
  const samples = [
    '',
    'a',
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    'TOBEORNOTTOBEORTOBEORNOT#',
    JSON.stringify({ lessons: { a: [12, 1], b: [3] }, blocks: { 'b-1': { v: 1 }, 'b-2': { v: 1, n: 2, k: 1 } } }),
    'àèìòù €  ✓ 中文 😀 emoji e accenti',
    'x'.repeat(50000)
  ];
  for (const text of samples) assert.equal(decompress(compress(text)), text);
});

test('compressione: dizionario pieno e ripartenza', () => {
  let text = '';
  let seed = 7;
  for (let i = 0; i < 40000; i += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    text += String.fromCharCode(32 + (seed % 90));
  }
  assert.equal(decompress(compress(text)), text);
});

test('compressione: riduce uno stato ripetitivo e usa caratteri sicuri', () => {
  const blocks = {};
  for (let i = 0; i < 300; i += 1) blocks['b-blocco-' + i] = { v: 1 };
  const json = JSON.stringify({ B: blocks });
  const packed = compress(json);
  assert.ok(packed.length < json.length / 2, `atteso meno della metà: ${packed.length} su ${json.length}`);
  assert.match(packed, /^[A-Za-z0-9_-]*$/);
});
