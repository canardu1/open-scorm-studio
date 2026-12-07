/** Menu dell'app. Le voci che riguardano il progetto vengono inviate al renderer come comandi. */
import { Menu } from 'electron';

export function buildMenu({ app, product, open, command }) {
  const isMac = process.platform === 'darwin';
  const send = (name) => () => command(name);
  const template = [
    ...(isMac
      ? [{
          label: product,
          submenu: [
            { role: 'about', label: `Informazioni su ${product}` },
            { type: 'separator' },
            { role: 'services', label: 'Servizi' },
            { type: 'separator' },
            { role: 'hide', label: `Nascondi ${product}` },
            { role: 'hideOthers', label: 'Nascondi altre' },
            { role: 'unhide', label: 'Mostra tutte' },
            { type: 'separator' },
            { role: 'quit', label: `Esci da ${product}` }
          ]
        }]
      : []),
    {
      label: 'File',
      submenu: [
        { label: 'Nuovo corso…', accelerator: 'CmdOrCtrl+N', click: () => open('new') },
        { label: 'Apri corso…', accelerator: 'CmdOrCtrl+O', click: () => open('open') },
        { label: 'Apri il corso di esempio', click: () => open('example') },
        { type: 'separator' },
        { label: 'Salva', accelerator: 'CmdOrCtrl+S', click: send('save') },
        { label: 'Esporta…', accelerator: 'CmdOrCtrl+E', click: send('export') },
        { type: 'separator' },
        { role: 'close', label: 'Chiudi finestra' }
      ]
    },
    {
      label: 'Modifica',
      submenu: [
        { label: 'Annulla', accelerator: 'CmdOrCtrl+Z', click: send('undo') },
        { label: 'Ripristina', accelerator: 'Shift+CmdOrCtrl+Z', click: send('redo') },
        { type: 'separator' },
        { role: 'cut', label: 'Taglia' },
        { role: 'copy', label: 'Copia' },
        { role: 'paste', label: 'Incolla' },
        { role: 'selectAll', label: 'Seleziona tutto' },
        { type: 'separator' },
        { label: 'Duplica blocco', accelerator: 'CmdOrCtrl+D', click: send('duplicate') },
        { label: 'Elimina blocco', click: send('delete') }
      ]
    },
    {
      label: 'Vista',
      submenu: [
        { label: 'Contenuti', accelerator: 'CmdOrCtrl+1', click: send('tab:content') },
        { label: 'Design', accelerator: 'CmdOrCtrl+2', click: send('tab:design') },
        { label: 'Impostazioni', accelerator: 'CmdOrCtrl+3', click: send('tab:settings') },
        { label: 'Export', accelerator: 'CmdOrCtrl+4', click: send('tab:export') },
        { type: 'separator' },
        { label: 'Anteprima', accelerator: 'CmdOrCtrl+P', click: send('preview') },
        { type: 'separator' },
        { role: 'reload', label: 'Ricarica' },
        { role: 'toggleDevTools', label: 'Strumenti per sviluppatori' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Dimensioni reali' },
        { role: 'zoomIn', label: 'Ingrandisci' },
        { role: 'zoomOut', label: 'Riduci' },
        { role: 'togglefullscreen', label: 'Schermo intero' }
      ]
    },
    { role: 'windowMenu', label: 'Finestra' }
  ];
  return Menu.buildFromTemplate(template);
}
