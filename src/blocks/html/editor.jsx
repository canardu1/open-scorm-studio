import { useState } from 'preact/hooks';
import { Segmented } from '../shared/ItemsEditor.jsx';
import { _ } from '../../shared/ui-i18n.js';

const TABS = { html: 'HTML', css: 'CSS', js: 'JavaScript' };

export function HtmlEditor({ block, ctx }) {
  const [tab, setTab] = useState('html');
  return (
    <div class="html-editor">
      <Segmented label={_('Codice')} value={tab} options={TABS} onChange={setTab} />
      <textarea
        key={tab}
        class="code code-large"
        rows={10}
        spellcheck={false}
        aria-label={TABS[tab]}
        placeholder={tab === 'js' ? _('OSS.complete();   // segna il blocco come completato\nOSS.score(0.8);   // punteggio da 0 a 1 (se il blocco conta nel punteggio)\nOSS.lang          // lingua del corso') : ''}
        value={block[tab] || ''}
        onInput={(e) => ctx.set([tab], e.currentTarget.value)}
      />
      <p class="field-hint">{_('Il codice gira in un riquadro isolato: non può leggere né modificare il resto del corso.')}</p>
    </div>
  );
}

export default { component: HtmlEditor, inline: ['html', 'css', 'js'], subtitle: (block) => (block.graded ? _('Con punteggio') : '') };
