/** Scheda Design: per ora solo il tema preimpostato. Colori, font, logo e CSS arrivano nella fase 4. */
import * as cmd from '../model/commands.js';
import { THEME_PRESETS, normalizeTheme } from '../../shared/themes.js';

export function DesignTab({ store, state }) {
  const theme = normalizeTheme(state.project.course.theme);
  return (
    <div class="page">
      <section class="card panel page-section">
        <div class="kicker accent">Tema</div>
        <h2 class="display panel-title">Aspetto del player</h2>
        <div class="theme-grid">
          {Object.entries(THEME_PRESETS).map(([id, preset]) => (
            <button
              type="button"
              class={`theme-tile${theme.preset === id ? ' is-active' : ''}`}
              aria-pressed={theme.preset === id}
              onClick={() => store.apply((p) => cmd.setCourseField(p, ['theme'], { ...p.course.theme, preset: id }))}
              style={{ background: preset.colors.background, color: preset.colors.text }}
            >
              <span class="theme-swatches">
                {['primary', 'accent', 'surface'].map((k) => <span style={{ background: preset.colors[k] }} />)}
              </span>
              <span class="theme-name">{preset.label}</span>
            </button>
          ))}
        </div>
        <p class="field-hint">Colori personalizzati, font, logo e CSS arrivano nella fase 4. Il CSS si può già scrivere a mano in theme/custom.css dentro la cartella del corso.</p>
      </section>
    </div>
  );
}
