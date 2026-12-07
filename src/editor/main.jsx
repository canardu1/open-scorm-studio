import { render } from 'preact';
import '../shared/strings-en/index.js';
import { setUiLanguage } from '../shared/ui-i18n.js';
import { App } from './App.jsx';
import './styles/editor.css';

// La lingua dell'interfaccia la decide il processo principale (preferenza o lingua del sistema).
setUiLanguage(window.rq.uiLanguage());
document.documentElement.lang = window.rq.uiLanguage();
render(<App />, document.getElementById('app'));
