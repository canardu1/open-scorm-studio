/**
 * Compressione LZW per suspend_data, senza dipendenze e compatibile con browser vecchi.
 * Byte UTF-8 → codici LZW da 9 a 12 bit → base64url (caratteri sicuri per ogni LMS).
 */

const CLEAR = 256;
const END = 257;
const FIRST = 258;
const MAX_CODE = 4096;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function widthFor(n) {
  let bits = 9;
  while (bits < 12 && (1 << bits) < n) bits += 1;
  return bits;
}

export function utf8Encode(text) {
  const out = [];
  for (let i = 0; i < text.length; i += 1) {
    let code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const low = text.charCodeAt(i + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
        i += 1;
      }
    }
    if (code < 0x80) out.push(code);
    else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000) out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    else out.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
  }
  return out;
}

export function utf8Decode(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i];
    let code;
    if (b < 0x80) { code = b; i += 1; }
    else if (b < 0xe0) { code = ((b & 31) << 6) | (bytes[i + 1] & 63); i += 2; }
    else if (b < 0xf0) { code = ((b & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63); i += 3; }
    else {
      code = ((b & 7) << 18) | ((bytes[i + 1] & 63) << 12) | ((bytes[i + 2] & 63) << 6) | (bytes[i + 3] & 63);
      i += 4;
    }
    if (code >= 0x10000) {
      code -= 0x10000;
      out += String.fromCharCode(0xd800 + (code >> 10), 0xdc00 + (code & 1023));
    } else {
      out += String.fromCharCode(code);
    }
  }
  return out;
}

function base64url(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    out += ALPHABET[(n >> 18) & 63] + ALPHABET[(n >> 12) & 63];
    if (i + 1 < bytes.length) out += ALPHABET[(n >> 6) & 63];
    if (i + 2 < bytes.length) out += ALPHABET[n & 63];
  }
  return out;
}

function fromBase64url(text) {
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of text) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) throw new Error('Carattere non valido nei dati compressi');
    buffer = (buffer << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  return bytes;
}

export function compress(text) {
  const bytes = utf8Encode(text);
  const out = [];
  let acc = 0;
  let accBits = 0;
  let emitted = 0;
  const emit = (code) => {
    const width = widthFor(FIRST + emitted);
    acc |= code << accBits;
    accBits += width;
    while (accBits >= 8) {
      out.push(acc & 255);
      acc >>>= 8;
      accBits -= 8;
    }
  };

  if (bytes.length) {
    let dict = new Map();
    let next = FIRST;
    let w = bytes[0];
    for (let i = 1; i < bytes.length; i += 1) {
      const c = bytes[i];
      const key = w * 256 + c;
      const found = dict.get(key);
      if (found !== undefined) {
        w = found;
        continue;
      }
      emit(w);
      emitted += 1;
      if (next < MAX_CODE) {
        dict.set(key, next);
        next += 1;
      } else {
        emit(CLEAR);
        dict = new Map();
        next = FIRST;
        emitted = 0;
      }
      w = c;
    }
    emit(w);
    emitted += 1;
  }
  emit(END);
  if (accBits > 0) out.push(acc & 255);
  return base64url(out);
}

export function decompress(encoded) {
  const bytes = fromBase64url(encoded);
  let pos = 0;
  let acc = 0;
  let accBits = 0;
  const read = (width) => {
    while (accBits < width) {
      if (pos >= bytes.length) throw new Error('Dati compressi troncati');
      acc |= bytes[pos] << accBits;
      pos += 1;
      accBits += 8;
    }
    const code = acc & ((1 << width) - 1);
    acc >>>= width;
    accBits -= width;
    return code;
  };

  const reset = () => {
    const d = [];
    for (let i = 0; i < 256; i += 1) d.push([i]);
    d.push(null, null);
    return d;
  };
  let dict = reset();
  let prev = null;
  let count = 0;
  const out = [];
  for (;;) {
    const code = read(widthFor(FIRST + count));
    if (code === END) break;
    if (code === CLEAR) {
      dict = reset();
      prev = null;
      count = 0;
      continue;
    }
    let entry;
    if (code < dict.length && dict[code]) entry = dict[code];
    else if (code === dict.length && prev) entry = prev.concat(prev[0]);
    else throw new Error('Codice LZW non valido');
    for (const b of entry) out.push(b);
    if (prev && dict.length < MAX_CODE) dict.push(prev.concat(entry[0]));
    prev = entry;
    count += 1;
  }
  return utf8Decode(out);
}
