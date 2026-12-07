/**
 * Dizionari inglesi dell'interfaccia, uno per area. Chiave: il testo italiano esatto passato a _().
 * test/ui-strings.test.js controlla che ogni _('…') del codice abbia la sua traduzione.
 */
import { registerStrings } from '../ui-i18n.js';
import app from './app.js';
import editor from './editor.js';
import tabs from './tabs.js';
import blocks from './blocks.js';

const parts = [app, editor, tabs, blocks];
for (const part of parts) registerStrings('en', part);
