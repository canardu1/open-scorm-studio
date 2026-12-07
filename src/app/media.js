/** Copia dei file media dentro la cartella media/ del progetto. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { crc32 } from '../export/zip.js';

function safeName(name) {
  const ext = path.extname(name).toLowerCase();
  const base = path.basename(name, path.extname(name))
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'file';
  return { base, ext };
}

async function sameContent(a, b) {
  try {
    const [x, y] = await Promise.all([fs.readFile(a), fs.readFile(b)]);
    return x.length === y.length && crc32(x) === crc32(y) && x.equals(y);
  } catch {
    return false;
  }
}

/**
 * Copia `source` in <progetto>/media/ con un nome pulito e univoco.
 * Se lo stesso file è già stato importato, riusa quello. Restituisce il percorso relativo.
 */
export async function importMedia(projectDir, source) {
  const mediaDir = path.join(projectDir, 'media');
  await fs.mkdir(mediaDir, { recursive: true });
  const { base, ext } = safeName(path.basename(source));
  if (path.resolve(path.dirname(source)) === path.resolve(mediaDir)) return `media/${path.basename(source)}`;
  for (let n = 1; ; n += 1) {
    const name = n === 1 ? `${base}${ext}` : `${base}-${n}${ext}`;
    const target = path.join(mediaDir, name);
    try {
      await fs.access(target);
      if (await sameContent(source, target)) return `media/${name}`;
    } catch {
      await fs.copyFile(source, target);
      return `media/${name}`;
    }
  }
}
