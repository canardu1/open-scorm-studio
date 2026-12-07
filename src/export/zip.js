/**
 * Scrittura ZIP senza dipendenze esterne (niente comando `zip`, funziona anche su Windows).
 * I file di testo piccoli vengono compressi (deflate), i media sono salvati così come sono
 * e letti a pezzi, quindi anche video grandi non finiscono tutti in memoria.
 */

import fs from 'node:fs/promises';
import { _ } from '../shared/ui-i18n.js';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(buffer, crc = 0) {
  let c = (crc ^ 0xffffffff) >>> 0;
  for (let i = 0; i < buffer.length; i += 1) c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const DEFLATE_EXTENSIONS = new Set(['.html', '.htm', '.js', '.css', '.json', '.xml', '.txt', '.vtt', '.svg', '.csv']);
const DEFLATE_MAX = 16 * 1024 * 1024;

function dosDateTime(date) {
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: ((Math.max(1980, date.getFullYear()) - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  };
}

async function fileCrc(filePath) {
  let crc = 0;
  for await (const chunk of createReadStream(filePath)) crc = crc32(chunk, crc);
  return crc;
}

/**
 * Crea un archivio ZIP da un elenco di file.
 * entries: [{ name: "percorso/nello/zip", path: "/percorso/sul/disco" }]
 */
export async function writeZip(outputPath, entries, { date = new Date() } = {}) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  const temp = outputPath + '.part';
  const fh = await fs.open(temp, 'w');
  const { time, date: day } = dosDateTime(date);
  const central = [];
  let offset = 0;
  const put = async (buffer) => {
    await fh.write(buffer, 0, buffer.length, offset);
    offset += buffer.length;
  };

  try {
    for (const entry of entries) {
      const name = Buffer.from(entry.name.split(path.sep).join('/'), 'utf8');
      const stat = await fs.stat(entry.path);
      if (stat.size >= 0xffffffff) throw new Error(_('File troppo grande per lo ZIP: {file}', { file: entry.name }));
      const deflate = DEFLATE_EXTENSIONS.has(path.extname(entry.path).toLowerCase()) && stat.size <= DEFLATE_MAX;

      let crc;
      let payload = null;
      if (deflate) {
        const raw = await fs.readFile(entry.path);
        crc = crc32(raw);
        payload = zlib.deflateRawSync(raw, { level: 9 });
      } else {
        crc = await fileCrc(entry.path);
      }
      const method = deflate ? 8 : 0;
      const compressedSize = deflate ? payload.length : stat.size;
      const headerOffset = offset;

      const local = Buffer.alloc(30);
      local.writeUInt32LE(0x04034b50, 0);
      local.writeUInt16LE(20, 4);
      local.writeUInt16LE(0x0800, 6);
      local.writeUInt16LE(method, 8);
      local.writeUInt16LE(time, 10);
      local.writeUInt16LE(day, 12);
      local.writeUInt32LE(crc, 14);
      local.writeUInt32LE(compressedSize, 18);
      local.writeUInt32LE(stat.size, 22);
      local.writeUInt16LE(name.length, 26);
      local.writeUInt16LE(0, 28);
      await put(local);
      await put(name);
      if (payload) await put(payload);
      else for await (const chunk of createReadStream(entry.path)) await put(chunk);

      const record = Buffer.alloc(46);
      record.writeUInt32LE(0x02014b50, 0);
      record.writeUInt16LE(20, 4);
      record.writeUInt16LE(20, 6);
      record.writeUInt16LE(0x0800, 8);
      record.writeUInt16LE(method, 10);
      record.writeUInt16LE(time, 12);
      record.writeUInt16LE(day, 14);
      record.writeUInt32LE(crc, 16);
      record.writeUInt32LE(compressedSize, 20);
      record.writeUInt32LE(stat.size, 24);
      record.writeUInt16LE(name.length, 28);
      record.writeUInt32LE(headerOffset, 42);
      central.push(record, name);
      if (offset >= 0xffffffff) throw new Error(_('Pacchetto troppo grande (oltre 4 GB).'));
    }

    const centralOffset = offset;
    for (const part of central) await put(part);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(entries.length, 8);
    end.writeUInt16LE(entries.length, 10);
    end.writeUInt32LE(offset - centralOffset, 12);
    end.writeUInt32LE(centralOffset, 16);
    await put(end);
    await fh.close();
    await fs.rename(temp, outputPath);
  } catch (error) {
    await fh.close().catch(() => {});
    await fs.rm(temp, { force: true });
    throw error;
  }
  return outputPath;
}
