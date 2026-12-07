/**
 * Controllo delle nuove versioni: chiede a GitHub l'ultima release pubblicata (non bozze né
 * pre-release). Non invia dati dell'utente; l'app non si aggiorna da sola, mostra solo un avviso.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

export const RELEASES_API = 'https://api.github.com/repos/canardu1/open-scorm-studio/releases/latest';
export const RELEASES_PAGE = 'https://github.com/canardu1/open-scorm-studio/releases';
const DAY = 24 * 60 * 60 * 1000;

/** Confronta due versioni "1.2.3" (anche con la v davanti). >0 se a è più recente. */
export function compareVersions(a, b) {
  const parse = (v) => String(v).replace(/^v/, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}

/**
 * Restituisce { version, url, notes } se c'è una versione più recente e l'utente non l'ha
 * già scartata; altrimenti null. Al massimo una richiesta al giorno (cache in userData).
 */
export async function checkForUpdate({ currentVersion, userData, fetchJson, now = Date.now() }) {
  const file = path.join(userData, 'updates.json');
  let cache = {};
  try {
    cache = JSON.parse(await fs.readFile(file, 'utf8')) || {};
  } catch { /* prima volta */ }
  let latest = cache.latest;
  if (!latest || !cache.checkedAt || now - cache.checkedAt > DAY) {
    try {
      const release = await fetchJson(RELEASES_API);
      if (release && typeof release.tag_name === 'string' && !release.draft && !release.prerelease) {
        const url = typeof release.html_url === 'string' && release.html_url.startsWith(RELEASES_PAGE + '/') ? release.html_url : RELEASES_PAGE;
        latest = { version: release.tag_name.replace(/^v/, ''), url, notes: String(release.body || '').slice(0, 2000) };
      }
      cache = { ...cache, latest, checkedAt: now };
      await fs.mkdir(userData, { recursive: true });
      await fs.writeFile(file, JSON.stringify(cache, null, 2));
    } catch {
      return null; // offline o GitHub non raggiungibile: si riprova al prossimo avvio
    }
  }
  if (!latest || compareVersions(latest.version, currentVersion) <= 0) return null;
  if (cache.dismissed === latest.version) return null;
  return latest;
}

export async function dismissUpdate(userData, version) {
  const file = path.join(userData, 'updates.json');
  let cache = {};
  try {
    cache = JSON.parse(await fs.readFile(file, 'utf8')) || {};
  } catch { /* niente */ }
  await fs.writeFile(file, JSON.stringify({ ...cache, dismissed: version }, null, 2));
}
