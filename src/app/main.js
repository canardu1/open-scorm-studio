/**
 * Processo principale di Electron. Il codice legato a Electron sta solo qui, in
 * menu.js e in preload.cjs: tutto il resto (formato, export, player) è riusabile
 * anche con un altro guscio (per esempio Tauri).
 */

import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { app, BrowserWindow, dialog, ipcMain, net, protocol, shell, Menu } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadProject, createProject, ProjectStore } from '../core/project-fs.js';
import { slugify } from '../core/format.js';
import { exportCourse, courseData, DEFAULT_PLAYER_DIR } from '../export/package.js';
import { buildThemeCss } from '../shared/themes.js';
import { t } from '../shared/i18n.js';
import { createRecent } from './recent.js';
import { importMedia } from './media.js';
import { buildMenu } from './menu.js';
import { checkForUpdate, dismissUpdate, RELEASES_PAGE } from './updates.js';
import { createSettings } from './settings.js';
import '../shared/strings-en/index.js';
import { _, setUiLanguage, uiLanguage, uiLanguageFromLocale } from '../shared/ui-i18n.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EDITOR_DIR = path.join(ROOT, 'build', 'editor');
const EXAMPLE_DIR = path.join(ROOT, 'examples', 'sicurezza-base.scormstudio');
const PRODUCT = 'Open SCORM Studio';

protocol.registerSchemesAsPrivileged([
  { scheme: 'rq', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
]);

app.setName(PRODUCT);
// Gli screenshot e le prove automatiche non toccano i dati dell'utente (progetti recenti).
if (process.env.RQ_SCREENSHOT && process.env.RQ_USER_DATA) app.setPath('userData', process.env.RQ_USER_DATA);
// Fino alla 1.0.0 l'app si chiamava «RQ Studio»: la prima volta riprende le sue preferenze.
if (!process.env.RQ_USER_DATA) {
  const settingsFile = path.join(app.getPath('userData'), 'settings.json');
  const old = path.join(app.getPath('appData'), 'RQ Studio', 'settings.json');
  try {
    if (!existsSync(settingsFile) && existsSync(old)) {
      mkdirSync(path.dirname(settingsFile), { recursive: true });
      copyFileSync(old, settingsFile);
    }
  } catch { /* preferenze perse: si riparte da quelle predefinite */ }
}
const recent = createRecent(app.getPath('userData'));

/** Finestre aperte: chiave dell'host rq:// → contesto della finestra. */
const contexts = new Map();

function contextOf(event) {
  for (const ctx of contexts.values()) if (ctx.win.webContents === event.sender) return ctx;
  throw new Error('Finestra sconosciuta');
}

function inside(dir, rel) {
  const full = path.resolve(dir, rel);
  return full === dir || full.startsWith(dir + path.sep) ? full : null;
}

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4', '.vtt': 'text/vtt',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.aac': 'audio/aac', '.csv': 'text/csv'
};

function text(body, type, status = 200) {
  return new Response(body, { status, headers: { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' } });
}

async function file(full, request) {
  if (!full) return text('Non trovato', 'text/plain', 404);
  let stat;
  try {
    stat = await fs.stat(full);
  } catch {
    return text('Non trovato', 'text/plain', 404);
  }
  const type = MIME[path.extname(full).toLowerCase()] || 'application/octet-stream';
  // Audio e video chiedono parti del file (Range): senza, nell'anteprima non si può spostare la riproduzione.
  const range = request?.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && stat.size > 0) {
    let start = range[1] === '' ? Math.max(0, stat.size - Number(range[2])) : Number(range[1]);
    let end = range[1] !== '' && range[2] !== '' ? Number(range[2]) : stat.size - 1;
    end = Math.min(end, stat.size - 1, start + 8 * 1024 * 1024 - 1);
    if (start > end || start >= stat.size) {
      return new Response(null, { status: 416, headers: { 'content-range': `bytes */${stat.size}` } });
    }
    const handle = await fs.open(full, 'r');
    try {
      const buffer = Buffer.alloc(end - start + 1);
      await handle.read(buffer, 0, buffer.length, start);
      return new Response(buffer, {
        status: 206,
        headers: { 'content-type': type, 'content-range': `bytes ${start}-${end}/${stat.size}`, 'accept-ranges': 'bytes', 'content-length': String(buffer.length), 'cache-control': 'no-store' }
      });
    } finally {
      await handle.close();
    }
  }
  const response = await net.fetch(pathToFileURL(full).toString());
  const headers = new Headers(response.headers);
  headers.set('content-type', MIME[path.extname(full).toLowerCase()] || headers.get('content-type') || 'application/octet-stream');
  headers.set('cache-control', 'no-store');
  headers.set('accept-ranges', 'bytes');
  return new Response(response.body, { status: response.status, headers });
}

/**
 * rq://app/...            l'interfaccia dell'editor (build/editor)
 * rq://w<id>/media/...    i file del progetto aperto nella finestra
 * rq://w<id>/preview/...  il player con i dati del progetto in memoria (anteprima)
 * rq://w<id>/lms12/... e lms2004/...  Test SCORM: il corso come nel pacchetto, con l'LMS finto
 */
const LMS_HOST_HTML = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Test SCORM</title>
<style>html,body,iframe{margin:0;width:100%;height:100%;border:0;display:block;background:#101217}</style></head>
<body><iframe id="player" title="Player"></iframe><script src="lms-host.js"></script></body></html>`;

async function handleRq(request) {
  const url = new URL(request.url);
  const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if (url.host === 'app') return file(inside(EDITOR_DIR, rel || 'index.html'));

  const ctx = contexts.get(url.host);
  if (!ctx || !ctx.dir) return text('Progetto non aperto', 'text/plain', 404);

  const mode = /^(preview|lms12|lms2004)\//.exec(rel)?.[1];
  if (mode) {
    const sub = rel.slice(mode.length + 1);
    const lmsVersion = mode === 'lms12' ? '1.2' : mode === 'lms2004' ? '2004' : null;
    if (lmsVersion && sub === 'index.html') return text(LMS_HOST_HTML, 'text/html');
    if (lmsVersion && sub === 'lms-host.js') return file(path.join(DEFAULT_PLAYER_DIR, 'lms-host.js'));
    if (['player.html', 'player.css', 'player.js'].includes(sub)) return file(path.join(DEFAULT_PLAYER_DIR, sub));
    if (sub.startsWith('fonts/')) return file(inside(path.join(DEFAULT_PLAYER_DIR, 'fonts'), sub.slice('fonts/'.length)));
    const project = ctx.preview?.project || ctx.project;
    if (sub === 'course-data.js') {
      const data = lmsVersion ? courseData(project, lmsVersion) : courseData(project, 'none', { preview: true, previewLanguage: ctx.preview?.lang });
      return text(`window.COURSE_DATA=${JSON.stringify(data)};\n`, 'text/javascript');
    }
    if (sub === 'theme.css') {
      let custom = '';
      try {
        custom = await fs.readFile(path.join(ctx.dir, 'theme', 'custom.css'), 'utf8');
      } catch { /* nessun CSS personalizzato */ }
      return text(buildThemeCss(project.course.theme, custom), 'text/css');
    }
    return file(sub.startsWith('media/') ? inside(ctx.dir, sub) : null, request);
  }
  if (rel.startsWith('media/') || rel.startsWith('theme/')) return file(inside(ctx.dir, rel), request);
  return text('Non trovato', 'text/plain', 404);
}

// ------------------------------------------------------------------ finestre

let nextId = 1;

function createWindow() {
  const key = `w${nextId++}`;
  const win = new BrowserWindow({
    width: 1480,
    height: 980,
    minWidth: 1100,
    minHeight: 720,
    title: PRODUCT,
    backgroundColor: '#0e1015',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 18 },
    show: false,
    webPreferences: {
      preload: path.join(ROOT, 'src', 'app', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  const ctx = { key, win, dir: null, store: null, project: null, preview: null, closing: false };
  contexts.set(key, ctx);

  win.once('ready-to-show', () => win.show());
  win.on('closed', () => contexts.delete(key));
  win.on('close', (event) => {
    if (ctx.closing || !ctx.dir) return;
    event.preventDefault();
    ctx.closing = true;
    // Il renderer salva le modifiche in sospeso, poi la finestra si chiude.
    const done = () => {
      clearTimeout(timer);
      ipcMain.removeListener('app:flushed', onFlushed);
      if (!win.isDestroyed()) win.close();
    };
    const onFlushed = (e) => {
      if (e.sender === win.webContents) done();
    };
    const timer = setTimeout(done, 4000);
    ipcMain.on('app:flushed', onFlushed);
    win.webContents.send('app:command', 'flush');
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('rq://app/')) event.preventDefault();
  });
  win.loadURL(`rq://app/index.html?w=${key}`);
  return ctx;
}

function focusedContext() {
  const win = BrowserWindow.getFocusedWindow();
  for (const ctx of contexts.values()) if (ctx.win === win) return ctx;
  return null;
}

/** Contesto in cui aprire un progetto: la finestra corrente se è vuota, altrimenti una nuova. */
function contextForProject() {
  const ctx = focusedContext();
  return ctx && !ctx.dir ? ctx : createWindow();
}

async function openInContext(ctx, dir, { store, project } = {}) {
  if (!project) ({ store, project } = await loadProject(dir));
  ctx.dir = dir;
  ctx.store = store || new ProjectStore(dir);
  ctx.project = project;
  ctx.preview = null;
  const title = t(project.course.title, project.course.defaultLanguage);
  ctx.win.setTitle(`${title} — ${PRODUCT}`);
  ctx.win.setRepresentedFilename(dir);
  app.addRecentDocument(dir);
  await recent.add(dir, title);
  return { dir, project, key: ctx.key };
}

async function sendOpen(ctx, payload) {
  const send = () => ctx.win.webContents.send('app:open', payload);
  if (ctx.win.webContents.isLoading()) ctx.win.webContents.once('did-finish-load', send);
  else send();
}

// ------------------------------------------------------------------ azioni

async function chooseNewProject(parent) {
  const result = await dialog.showSaveDialog(parent, {
    title: _('Nuovo corso'),
    defaultPath: path.join(app.getPath('documents'), _('Nuovo corso') + '.scormstudio'),
    buttonLabel: 'Crea',
    nameFieldLabel: _('Nome del corso:'),
    properties: ['createDirectory']
  });
  if (result.canceled || !result.filePath) return null;
  let dir = result.filePath;
  if (!dir.endsWith('.scormstudio')) dir += '.scormstudio';
  const title = path.basename(dir, '.scormstudio');
  const created = await createProject(dir, { title, language: 'it' });
  return { dir, ...created };
}

async function chooseExistingProject(parent) {
  const result = await dialog.showOpenDialog(parent, {
    title: _('Apri corso'),
    message: _('Scegli la cartella del corso (.scormstudio)'),
    defaultPath: app.getPath('documents'),
    properties: ['openDirectory', 'treatPackageAsDirectory']
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return result.filePaths[0];
}

/** Il corso di esempio viene copiato in Documenti/Open SCORM Studio, così l'originale resta intatto. */
async function exampleCopy() {
  const base = path.join(app.getPath('documents'), PRODUCT);
  await fs.mkdir(base, { recursive: true });
  for (let n = 1; ; n += 1) {
    const name = _('Esempio sicurezza');
    const dir = path.join(base, n === 1 ? `${name}.scormstudio` : `${name} ${n}.scormstudio`);
    try {
      await fs.access(dir);
    } catch {
      await fs.cp(EXAMPLE_DIR, dir, { recursive: true });
      return dir;
    }
  }
}

async function menuOpen(kind, dir) {
  try {
    const parent = focusedContext()?.win;
    if (kind === 'new') {
      const created = await chooseNewProject(parent);
      if (!created) return;
      const ctx = contextForProject();
      sendOpen(ctx, await openInContext(ctx, created.dir, created));
    } else {
      const target = dir || (kind === 'example' ? await exampleCopy() : await chooseExistingProject(parent));
      if (!target) return;
      const existing = [...contexts.values()].find((c) => c.dir === target);
      if (existing) return existing.win.focus();
      const ctx = contextForProject();
      sendOpen(ctx, await openInContext(ctx, target));
    }
  } catch (error) {
    dialog.showErrorBox(_('Impossibile aprire il corso'), error.message);
  }
}

let settings = null;

function refreshMenu() {
  Menu.setApplicationMenu(buildMenu({ app, product: PRODUCT, open: menuOpen, command: sendCommand, recent, uiLanguage: uiLanguage(), setUiLanguage: changeUiLanguage }));
}

/** Cambia la lingua dell'interfaccia: salva i corsi aperti, poi ricarica le finestre (il corso resta aperto). */
async function changeUiLanguage(lang) {
  if (lang === uiLanguage()) return;
  setUiLanguage(lang);
  await settings.set({ uiLanguage: lang });
  refreshMenu();
  for (const ctx of contexts.values()) {
    if (ctx.win.isDestroyed()) continue;
    await new Promise((resolve) => {
      const timer = setTimeout(done, 2000);
      function done() {
        clearTimeout(timer);
        ipcMain.removeListener('app:flushed', onFlushed);
        resolve();
      }
      function onFlushed(e) {
        if (e.sender === ctx.win.webContents) done();
      }
      ipcMain.on('app:flushed', onFlushed);
      ctx.win.webContents.send('app:command', 'flush');
    });
    if (!ctx.win.isDestroyed()) ctx.win.webContents.reload();
  }
}

function sendCommand(command) {
  const ctx = focusedContext();
  if (ctx) ctx.win.webContents.send('app:command', command);
}

// ------------------------------------------------------------------ IPC

function registerIpc() {
  ipcMain.on('app:ui-language', (event) => { event.returnValue = uiLanguage(); });
  ipcMain.handle('app:startup', async (event) => {
    const ctx = contextOf(event);
    return {
      key: ctx.key,
      recent: await recent.list(),
      open: ctx.dir ? { dir: ctx.dir, project: ctx.project, key: ctx.key } : null,
      platform: process.platform
    };
  });

  ipcMain.handle('project:new', async (event) => {
    const ctx = contextOf(event);
    const created = await chooseNewProject(ctx.win);
    if (!created) return null;
    return openInContext(ctx, created.dir, created);
  });

  ipcMain.handle('project:open', async (event, dir) => {
    const ctx = contextOf(event);
    const target = dir || (await chooseExistingProject(ctx.win));
    if (!target) return null;
    try {
      return await openInContext(ctx, target);
    } catch (error) {
      if (dir) await recent.remove(dir);
      return { error: error.message };
    }
  });

  ipcMain.handle('project:example', async (event) => openInContext(contextOf(event), await exampleCopy()));

  ipcMain.handle('project:save', async (event, project) => {
    const ctx = contextOf(event);
    if (!ctx.dir) throw new Error(_('Nessun progetto aperto'));
    const result = await ctx.store.save(project);
    ctx.project = project;
    ctx.win.setDocumentEdited(false);
    if (result.written.includes('course.json')) {
      const title = t(project.course.title, project.course.defaultLanguage);
      ctx.win.setTitle(`${title} — ${PRODUCT}`);
      recent.add(ctx.dir, title).catch(() => {});
    }
    return result;
  });

  ipcMain.on('project:dirty', (event, dirty) => {
    const ctx = contextOf(event);
    ctx.win.setDocumentEdited(Boolean(dirty));
  });

  ipcMain.handle('media:import', async (event, { accept = [], title = _('Scegli un file') } = {}) => {
    const ctx = contextOf(event);
    const result = await dialog.showOpenDialog(ctx.win, {
      title,
      properties: ['openFile'],
      filters: accept.length ? [{ name: _('File supportati'), extensions: accept }] : []
    });
    if (result.canceled || !result.filePaths[0]) return null;
    return importMedia(ctx.dir, result.filePaths[0]);
  });

  ipcMain.handle('file:read-text', async (event, { accept = ['csv', 'txt'], title = _('Scegli un file') } = {}) => {
    const ctx = contextOf(event);
    const result = await dialog.showOpenDialog(ctx.win, { title, properties: ['openFile'], filters: [{ name: _('Testo'), extensions: accept }] });
    if (result.canceled || !result.filePaths[0]) return null;
    const full = result.filePaths[0];
    if ((await fs.stat(full)).size > 5 * 1024 * 1024) throw new Error(_('Il file supera i 5 MB.'));
    return { name: path.basename(full), content: await fs.readFile(full, 'utf8') };
  });

  ipcMain.handle('file:save-text', async (event, { content, defaultName = 'file.csv', title = _('Salva il file'), accept = ['csv'] } = {}) => {
    const ctx = contextOf(event);
    const result = await dialog.showSaveDialog(ctx.win, { title, defaultPath: defaultName, filters: [{ name: _('Testo'), extensions: accept }] });
    if (result.canceled || !result.filePath) return null;
    await fs.writeFile(result.filePath, String(content), 'utf8');
    return { path: result.filePath };
  });

  ipcMain.on('preview:update', (event, preview) => {
    contextOf(event).preview = preview;
  });

  ipcMain.handle('export:run', async (event, { target, project }) => {
    const ctx = contextOf(event);
    const names = { scorm12: 'scorm12', scorm2004: 'scorm2004', html: 'html' };
    const title = t(project.course.title, project.course.defaultLanguage);
    // Solo per le prove automatiche (con RQ_SCREENSHOT): esporta senza chiedere dove.
    const result = process.env.RQ_SCREENSHOT && process.env.RQ_EXPORT_TO ? { filePath: process.env.RQ_EXPORT_TO } : await dialog.showSaveDialog(ctx.win, {
      title: _('Esporta il corso'),
      defaultPath: path.join(path.dirname(ctx.dir), `${slugify(title)}-${names[target]}.zip`),
      filters: [{ name: _('Pacchetto ZIP'), extensions: ['zip'] }]
    });
    if (result.canceled || !result.filePath) return null;
    try {
      await ctx.store.save(project);
      const out = await exportCourse({ projectDir: ctx.dir, target, outputPath: result.filePath, project });
      return { outputPath: out.outputPath, files: out.files.length };
    } catch (error) {
      return { error: error.message, validation: error.validation || null };
    }
  });

  ipcMain.on('shell:reveal', (_event, target) => shell.showItemInFolder(target));
  ipcMain.handle('update:dismiss', async (_event, version) => dismissUpdate(app.getPath('userData'), String(version)));
  ipcMain.on('update:open', (_event, url) => {
    const target = typeof url === 'string' && url.startsWith(RELEASES_PAGE) ? url : RELEASES_PAGE;
    shell.openExternal(target);
  });

  ipcMain.on('app:ready', (event) => {
    const ctx = contextOf(event);
    if (process.env.RQ_SCREENSHOT) screenshot(ctx);
    else notifyUpdate(ctx);
  });
}

/**
 * Avviso di nuova versione, una volta per finestra. Solo nell'app installata
 * (o con RQ_UPDATE_CHECK=1 per provarlo); RQ_NO_UPDATE_CHECK=1 lo disattiva.
 */
async function notifyUpdate(ctx) {
  if (ctx.updateChecked || process.env.RQ_NO_UPDATE_CHECK) return;
  if (!app.isPackaged && !process.env.RQ_UPDATE_CHECK) return;
  ctx.updateChecked = true;
  const fetchJson = async (url) => {
    const response = await net.fetch(url, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'Open-SCORM-Studio' } });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  };
  const update = await checkForUpdate({ currentVersion: app.getVersion(), userData: app.getPath('userData'), fetchJson });
  if (update && !ctx.win.isDestroyed()) ctx.win.webContents.send('app:update', update);
}

/** Per lo sviluppo: RQ_OPEN=<cartella> RQ_SCREENSHOT=<png> salva una schermata e chiude l'app. */
async function screenshot(ctx) {
  const delay = Number(process.env.RQ_SCREENSHOT_DELAY || 1800);
  const size = /^(\d+)x(\d+)$/.exec(process.env.RQ_WINDOW_SIZE || '');
  if (size) ctx.win.setSize(Number(size[1]), Number(size[2]));
  if (process.env.RQ_COMMANDS) {
    for (const command of process.env.RQ_COMMANDS.split(',')) {
      await new Promise((r) => setTimeout(r, 300));
      ctx.win.webContents.send('app:command', command);
    }
  }
  if (process.env.RQ_SCRIPT) {
    // Prova automatica: esegue uno script nell'interfaccia e ne salva il risultato.
    const code = await fs.readFile(process.env.RQ_SCRIPT, 'utf8');
    let result;
    try {
      result = { ok: true, value: await ctx.win.webContents.executeJavaScript(code, true) };
    } catch (error) {
      result = { ok: false, error: String(error?.message || error) };
    }
    await fs.writeFile(process.env.RQ_SCRIPT_OUT || process.env.RQ_SCREENSHOT + '.json', JSON.stringify(result, null, 2));
  }
  await new Promise((r) => setTimeout(r, delay));
  const image = await ctx.win.webContents.capturePage();
  await fs.writeFile(process.env.RQ_SCREENSHOT, image.toPNG());
  ctx.closing = true;
  app.quit();
}

// ------------------------------------------------------------------ avvio

app.whenReady().then(async () => {
  protocol.handle('rq', handleRq);
  registerIpc();
  settings = createSettings(app.getPath('userData'));
  const saved = (await settings.load()).uiLanguage;
  setUiLanguage(process.env.RQ_UI_LANG || saved || uiLanguageFromLocale(app.getPreferredSystemLanguages?.()[0] || app.getLocale()));
  refreshMenu();
  const ctx = createWindow();
  if (process.env.RQ_SCREENSHOT) {
    const [w, h] = (process.env.RQ_SIZE || '1440x1000').split('x').map(Number);
    ctx.win.setContentSize(w, h);
  }
  if (process.env.RQ_OPEN) {
    try {
      sendOpen(ctx, await openInContext(ctx, path.resolve(process.env.RQ_OPEN)));
    } catch (error) {
      dialog.showErrorBox(_('Impossibile aprire il corso'), error.message);
    }
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('open-file', (event, target) => {
  event.preventDefault();
  if (app.isReady()) menuOpen('open', target);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' || process.env.RQ_SCREENSHOT) app.quit();
});
