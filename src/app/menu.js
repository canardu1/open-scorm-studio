/** Menu dell'app. Le voci che riguardano il progetto vengono inviate al renderer come comandi. */
import { Menu } from 'electron';
import { _ } from '../shared/ui-i18n.js';

export function buildMenu({ app, product, open, command, uiLanguage = 'it', setUiLanguage = () => {} }) {
  const isMac = process.platform === 'darwin';
  const send = (name) => () => command(name);
  const template = [
    ...(isMac
      ? [{
          label: product,
          submenu: [
            { role: 'about', label: _('Informazioni su {app}', { app: product }) },
            { type: 'separator' },
            { role: 'services', label: _('Servizi') },
            { type: 'separator' },
            { role: 'hide', label: _('Nascondi {app}', { app: product }) },
            { role: 'hideOthers', label: _('Nascondi altre') },
            { role: 'unhide', label: _('Mostra tutte') },
            { type: 'separator' },
            { role: 'quit', label: _('Esci da {app}', { app: product }) }
          ]
        }]
      : []),
    {
      label: _('File'),
      submenu: [
        { label: _('Nuovo corso…'), accelerator: 'CmdOrCtrl+N', click: () => open('new') },
        { label: _('Apri corso…'), accelerator: 'CmdOrCtrl+O', click: () => open('open') },
        { label: _('Apri il corso di esempio'), click: () => open('example') },
        { type: 'separator' },
        { label: _('Salva'), accelerator: 'CmdOrCtrl+S', click: send('save') },
        { label: _('Esporta…'), accelerator: 'CmdOrCtrl+E', click: send('export') },
        { type: 'separator' },
        { role: 'close', label: _('Chiudi finestra') }
      ]
    },
    {
      label: _('Modifica'),
      submenu: [
        { label: _('Annulla'), accelerator: 'CmdOrCtrl+Z', click: send('undo') },
        { label: _('Ripristina'), accelerator: 'Shift+CmdOrCtrl+Z', click: send('redo') },
        { type: 'separator' },
        { role: 'cut', label: _('Taglia') },
        { role: 'copy', label: _('Copia') },
        { role: 'paste', label: _('Incolla') },
        { role: 'selectAll', label: _('Seleziona tutto') },
        { type: 'separator' },
        { label: _('Duplica blocco'), accelerator: 'CmdOrCtrl+D', click: send('duplicate') },
        { label: _('Elimina blocco'), click: send('delete') }
      ]
    },
    {
      label: _('Vista'),
      submenu: [
        { label: _('Contenuti'), accelerator: 'CmdOrCtrl+1', click: send('tab:content') },
        { label: _('Design'), accelerator: 'CmdOrCtrl+2', click: send('tab:design') },
        { label: _('Traduzioni'), accelerator: 'CmdOrCtrl+3', click: send('tab:translations') },
        { label: _('Impostazioni'), accelerator: 'CmdOrCtrl+4', click: send('tab:settings') },
        { label: _('Export'), accelerator: 'CmdOrCtrl+5', click: send('tab:export') },
        { type: 'separator' },
        { label: _('Anteprima'), accelerator: 'CmdOrCtrl+P', click: send('preview') },
        { type: 'separator' },
        { role: 'reload', label: _('Ricarica') },
        { role: 'toggleDevTools', label: _('Strumenti per sviluppatori') },
        { type: 'separator' },
        { role: 'resetZoom', label: _('Dimensioni reali') },
        { role: 'zoomIn', label: _('Ingrandisci') },
        { role: 'zoomOut', label: _('Riduci') },
        { role: 'togglefullscreen', label: _('Schermo intero') },
        { type: 'separator' },
        {
          // I nomi delle lingue restano nella loro lingua: chi non capisce l'altra la ritrova.
          label: _('Lingua dell\'interfaccia'),
          submenu: [
            { label: 'Italiano', type: 'radio', checked: uiLanguage === 'it', click: () => setUiLanguage('it') },
            { label: 'English', type: 'radio', checked: uiLanguage === 'en', click: () => setUiLanguage('en') }
          ]
        }
      ]
    },
    { role: 'windowMenu', label: _('Finestra') }
  ];
  return Menu.buildFromTemplate(template);
}
