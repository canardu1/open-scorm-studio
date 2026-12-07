/** Progetti aperti di recente, salvati in userData/recent.json. */
import fs from 'node:fs/promises';
import path from 'node:path';

const LIMIT = 8;

export function createRecent(userData) {
  const file = path.join(userData, 'recent.json');

  async function list() {
    try {
      const items = JSON.parse(await fs.readFile(file, 'utf8'));
      return Array.isArray(items) ? items.filter((i) => i && typeof i.dir === 'string') : [];
    } catch {
      return [];
    }
  }

  async function add(dir, title) {
    const items = (await list()).filter((i) => i.dir !== dir);
    items.unshift({ dir, title, openedAt: new Date().toISOString() });
    await fs.mkdir(userData, { recursive: true });
    await fs.writeFile(file, JSON.stringify(items.slice(0, LIMIT), null, 2));
  }

  async function remove(dir) {
    const items = (await list()).filter((i) => i.dir !== dir);
    await fs.writeFile(file, JSON.stringify(items, null, 2));
  }

  return { list, add, remove };
}
