/** Preferenze dell'app (non del corso), in userData/settings.json. Per ora: lingua dell'interfaccia. */
import fs from 'node:fs/promises';
import path from 'node:path';

export function createSettings(userData) {
  const file = path.join(userData, 'settings.json');
  let cache = null;
  async function load() {
    if (cache) return cache;
    try {
      cache = JSON.parse(await fs.readFile(file, 'utf8')) || {};
    } catch {
      cache = {};
    }
    return cache;
  }
  async function set(patch) {
    cache = { ...(await load()), ...patch };
    await fs.mkdir(userData, { recursive: true });
    await fs.writeFile(file, JSON.stringify(cache, null, 2));
    return cache;
  }
  return { load, set };
}
