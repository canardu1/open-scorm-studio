/** Colonna destra: anteprima del player sul blocco selezionato e proprietà del blocco. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { blockDefinitions } from '../../blocks/definitions.js';
import { blockEditors } from '../../blocks/editors.js';
import * as cmd from '../model/commands.js';
import { blockContext } from './block-context.js';
import { PropField, Field } from './fields.jsx';
import { _ } from '../../shared/ui-i18n.js';

/** Iframe del player. Si ricarica quando cambia il progetto, si sposta quando cambia la selezione. */
export function PlayerFrame({ windowKey, revision, selection, className = '', scale = 1, width }) {
  const ref = useRef(null);
  const selectionRef = useRef(selection);
  selectionRef.current = selection;
  const focus = () => {
    const sel = selectionRef.current;
    ref.current?.contentWindow?.postMessage({ type: 'oss-preview-focus', lessonId: sel.lessonId, blockId: sel.blockId }, '*');
  };
  useEffect(focus, [selection.lessonId, selection.blockId]);
  // La selezione non fa parte dell'indirizzo: cambiarla non deve ricaricare il player.
  const src = `rq://${windowKey}/preview/player.html?r=${revision}`;
  return (
    <div class={`player-frame ${className}`} style={width ? { '--frame-w': width + 'px', '--frame-scale': scale } : null}>
      <iframe ref={ref} src={src} title={_('Anteprima del player')} onLoad={focus} />
    </div>
  );
}

function PreviewCard({ windowKey, revision, selection, onOpenLarge }) {
  const [mode, setMode] = useState('desktop');
  return (
    <section class="card panel preview-card">
      <div class="panel-row">
        <div class="kicker">{_('Anteprima // Player')}</div>
        <div class="segmented" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'desktop'} class={mode === 'desktop' ? 'is-active' : ''} onClick={() => setMode('desktop')}>Desktop</button>
          <button type="button" role="tab" aria-selected={mode === 'mobile'} class={mode === 'mobile' ? 'is-active' : ''} onClick={() => setMode('mobile')}>Mobile</button>
        </div>
      </div>
      <div class={`preview-stage is-${mode}`}>
        <PlayerFrame
          windowKey={windowKey}
          revision={revision}
          selection={selection}
          className="is-thumb"
          width={mode === 'desktop' ? 1180 : 390}
          scale={mode === 'desktop' ? 0.24 : 0.5}
        />
      </div>
      <button type="button" class="btn-link" onClick={onOpenLarge}>{_('Mostra il blocco selezionato con il tema del corso, a schermo intero (⌘P)')}</button>
    </section>
  );
}

function Properties({ store, state, windowKey }) {
  const { project, selection, lang } = state;
  const found = selection.blockId ? cmd.findBlock(project, selection.blockId) : null;
  if (!found) {
    return (
      <section class="card panel props">
        <div class="kicker">{_('Blocco selezionato')}</div>
        <p class="field-hint">{_('Clicca su un blocco per vederne le proprietà.')}</p>
      </section>
    );
  }
  const { block } = found;
  const def = blockDefinitions.get(block.type);
  const inline = new Set(blockEditors[block.type]?.inline || []);
  const ctx = blockContext({ store, block, lang, key: windowKey });
  const fields = Object.entries(def.props).filter(([name, spec]) => !inline.has(name) && spec.kind !== 'list');
  return (
    <section class="card panel props">
      <div class="kicker">{_('Blocco selezionato')}</div>
      <h2 class="display props-title">{_(def.label)}</h2>
      {fields.map(([name, spec]) => (
        <PropField name={name} spec={spec} value={block[name]} ctx={ctx} onChange={(v, o) => ctx.set([name], v, o)} />
      ))}
      <Field label={_('Etichetta interna')} hint={_("Visibile solo nell'editor")}>
        <input type="text" value={block.label || ''} onInput={(e) => ctx.set(['label'], e.currentTarget.value)} />
      </Field>
      <Field label={_('Classe CSS')}>
        <input type="text" value={block.cssClass || ''} spellcheck={false} onInput={(e) => ctx.set(['cssClass'], e.currentTarget.value.replace(/[^A-Za-z0-9_ -]/g, ''))} />
      </Field>
      <p class="field-hint mono">id: {block.id}</p>
    </section>
  );
}

export function RightColumn({ store, state, windowKey, revision, showPreview, onOpenLarge }) {
  return (
    <aside class="right-col">
      {showPreview && <PreviewCard windowKey={windowKey} revision={revision} selection={state.selection} onOpenLarge={onOpenLarge} />}
      <Properties store={store} state={state} windowKey={windowKey} />
    </aside>
  );
}
