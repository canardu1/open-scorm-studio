import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const EXAMPLE = path.join(ROOT, 'examples', 'sicurezza-base.scormstudio');

export async function tempDir(prefix = 'oss-test-') {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

/** Copia il corso di esempio in una cartella temporanea, per i test che lo modificano. */
export async function copyExample() {
  const dir = path.join(await tempDir(), 'corso.scormstudio');
  await fs.cp(EXAMPLE, dir, { recursive: true });
  return dir;
}

export function unzipList(zipPath) {
  return execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' }).trim().split('\n');
}

export function unzipText(zipPath, name) {
  return execFileSync('unzip', ['-p', zipPath, name], { encoding: 'utf8' });
}

export function unzipTo(zipPath, dir) {
  execFileSync('unzip', ['-q', zipPath, '-d', dir]);
  return dir;
}
