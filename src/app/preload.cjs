/**
 * Ponte tra il renderer (sandbox, senza Node) e il processo principale.
 * Il renderer vede solo window.rq.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('rq', {
  startup: () => ipcRenderer.invoke('app:startup'),
  uiLanguage: () => ipcRenderer.sendSync('app:ui-language'),
  newProject: () => ipcRenderer.invoke('project:new'),
  openProject: (dir) => ipcRenderer.invoke('project:open', dir),
  openExample: () => ipcRenderer.invoke('project:example'),
  saveProject: (project) => ipcRenderer.invoke('project:save', project),
  setDirty: (dirty) => ipcRenderer.send('project:dirty', dirty),
  importMedia: (options) => ipcRenderer.invoke('media:import', options),
  readTextFile: (options) => ipcRenderer.invoke('file:read-text', options),
  saveTextFile: (options) => ipcRenderer.invoke('file:save-text', options),
  updatePreview: (preview) => ipcRenderer.send('preview:update', preview),
  exportCourse: (target, project) => ipcRenderer.invoke('export:run', { target, project }),
  reveal: (target) => ipcRenderer.send('shell:reveal', target),
  ready: () => ipcRenderer.send('app:ready'),
  flushed: () => ipcRenderer.send('app:flushed'),
  onOpen: (fn) => {
    const listener = (_event, payload) => fn(payload);
    ipcRenderer.on('app:open', listener);
    return () => ipcRenderer.removeListener('app:open', listener);
  },
  dismissUpdate: (version) => ipcRenderer.invoke('update:dismiss', version),
  openRelease: (url) => ipcRenderer.send('update:open', url),
  onUpdate: (fn) => {
    const listener = (_event, update) => fn(update);
    ipcRenderer.on('app:update', listener);
    return () => ipcRenderer.removeListener('app:update', listener);
  },
  onCommand: (fn) => {
    const listener = (_event, command) => fn(command);
    ipcRenderer.on('app:command', listener);
    return () => ipcRenderer.removeListener('app:command', listener);
  }
});
