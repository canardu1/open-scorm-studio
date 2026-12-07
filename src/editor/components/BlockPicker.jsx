/** Griglia «Aggiungi blocco»: i tipi disponibili e, spenti, quelli in arrivo. */
import { blockDefinitions } from '../../blocks/definitions.js';
import { upcomingBlocks } from '../../blocks/editors.js';

export function BlockPicker({ onPick, onClose }) {
  const available = blockDefinitions.all();
  return (
    <div class="picker" onKeyDown={(e) => e.key === 'Escape' && onClose?.()}>
      <div class="picker-head">
        <h2 class="display picker-title">Aggiungi blocco</h2>
        <span class="picker-hint">oppure digita / dentro un testo</span>
      </div>
      <div class="picker-grid">
        {available.map((def, i) => (
          <button type="button" class="picker-tile" onClick={() => onPick(def.type)} ref={(el) => i === 0 && el && setTimeout(() => el.focus(), 0)}>
            <span class="picker-name">{def.label}</span>
            <span class="picker-desc">{def.description}</span>
          </button>
        ))}
        {upcomingBlocks.map((b) => (
          <div class="picker-tile is-disabled" title="In arrivo" aria-disabled="true">
            <span class="picker-name">{b.label}</span>
            <span class="picker-desc">{b.description}</span>
            <span class="picker-soon">{b.phase || 'In arrivo'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
