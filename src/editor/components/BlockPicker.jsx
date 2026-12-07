/** Griglia «Aggiungi blocco»: i tipi disponibili e, spenti, quelli in arrivo. */
import { blockDefinitions } from '../../blocks/definitions.js';
import { upcomingBlocks } from '../../blocks/editors.js';
import { _ } from '../../shared/ui-i18n.js';

export function BlockPicker({ onPick, onClose }) {
  const available = blockDefinitions.all();
  return (
    <div class="picker" onKeyDown={(e) => e.key === 'Escape' && onClose?.()}>
      <div class="picker-head">
        <h2 class="display picker-title">{_('Aggiungi blocco')}</h2>
        <span class="picker-hint">{_('oppure digita / dentro un testo')}</span>
      </div>
      <div class="picker-grid">
        {available.map((def, i) => (
          <button type="button" class="picker-tile" onClick={() => onPick(def.type)} ref={(el) => i === 0 && el && setTimeout(() => el.focus(), 0)}>
            <span class="picker-name">{_(def.label)}</span>
            <span class="picker-desc">{_(def.description)}</span>
          </button>
        ))}
        {upcomingBlocks.map((item) => (
          <div class="picker-tile is-disabled" title={_('In arrivo')} aria-disabled="true">
            <span class="picker-name">{_(item.label)}</span>
            <span class="picker-desc">{_(item.description)}</span>
            <span class="picker-soon">{item.phase || _('In arrivo')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
