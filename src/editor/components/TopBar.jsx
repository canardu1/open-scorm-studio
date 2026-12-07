import { IconRedo, IconUndo } from './icons.jsx';
import { _ } from '../../shared/ui-i18n.js';

const TABS = [
  ['content', 'Contenuti'],
  ['design', 'Design'],
  ['translations', 'Traduzioni'],
  ['settings', 'Impostazioni'],
  ['export', 'Export']
];

const LANGUAGE_NAMES = { it: 'Italiano', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', pt: 'Português', ro: 'Română', pl: 'Polski' };
export const languageName = (code) => LANGUAGE_NAMES[code] || code.toUpperCase();

export function TopBar({ store, state, tab, setTab, saveStatus, onPreview, onExport }) {
  const { course } = state.project;
  const status = {
    saved: _('Salvato automaticamente'),
    saving: _('Salvataggio…'),
    pending: _('Modifiche in corso'),
    error: _('Errore di salvataggio')
  }[saveStatus];
  return (
    <div class="topbar-wrap">
    <header class="topbar">
      <div class="brand">
        <span class="display brand-name">Open SCORM Studio</span>
        <span class="kicker accent">SCORM // Editor</span>
      </div>
      <nav class="tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button type="button" role="tab" aria-selected={tab === id} class={`tab${tab === id ? ' is-active' : ''}`} onClick={() => setTab(id)}>
            {_(label)}
          </button>
        ))}
      </nav>
      <div class="topbar-end">
        <span class={`save-status is-${saveStatus}`} role="status"><span class="dot" />{status}</span>
        <button type="button" class="icon-btn" title={_('Annulla (⌘Z)')} disabled={!store.canUndo} onClick={() => store.undo()}><IconUndo /></button>
        <button type="button" class="icon-btn" title={_('Ripristina (⇧⌘Z)')} disabled={!store.canRedo} onClick={() => store.redo()}><IconRedo /></button>
        {course.languages.length > 1 && (
          <select class="lang-select" title={_('Lingua in modifica')} value={state.lang} onChange={(e) => store.setUi({ lang: e.currentTarget.value })}>
            {course.languages.map((l) => <option value={l}>{l.toUpperCase()} · {languageName(l)}</option>)}
          </select>
        )}
        <button type="button" class="btn" onClick={onPreview}>{_('Anteprima')}</button>
        <button type="button" class="btn btn-primary" onClick={onExport}>{_('Export SCORM')}</button>
      </div>
    </header>
    </div>
  );
}
