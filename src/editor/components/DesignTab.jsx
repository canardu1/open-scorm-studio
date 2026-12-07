/** Scheda Design: preset, colori, font, angoli, logo e CSS del corso, con l'anteprima accanto. */
import * as cmd from '../model/commands.js';
import { THEME_PRESETS, FONT_STACKS, HEADING_FONTS, RADIUS_VALUES, COLOR_KEYS, normalizeTheme, isHexColor } from '../../shared/themes.js';
import { PlayerFrame } from './RightColumn.jsx';

const COLOR_LABELS = { primary: 'Primario', accent: 'Accento', background: 'Sfondo', surface: 'Superfici', text: 'Testo' };

export function DesignTab({ store, state, windowKey, revision }) {
  const raw = state.project.course.theme || {};
  const theme = normalizeTheme(raw);
  const setTheme = (patch, opts) => store.apply((p) => cmd.setCourseField(p, ['theme'], { ...p.course.theme, ...patch }), opts);
  // Un preset riparte dai suoi valori: colori, font e angoli personalizzati si azzerano. Logo e CSS restano.
  const pickPreset = (id) => store.apply((p) => cmd.setCourseField(p, ['theme'], { preset: id, logo: p.course.theme?.logo || '', customCss: p.course.theme?.customCss || '', headingFont: p.course.theme?.headingFont }));
  const chooseLogo = async () => {
    const rel = await window.rq.importMedia({ accept: ['png', 'jpg', 'jpeg', 'svg', 'webp'], title: 'Scegli il logo' });
    if (rel) setTheme({ logo: rel });
  };
  const preset = THEME_PRESETS[theme.preset];
  const customized = COLOR_KEYS.some((k) => isHexColor(raw.colors?.[k]) && raw.colors[k].toLowerCase() !== preset.colors[k]);
  return (
    <div class="page design-page">
      <div class="design-controls">
        <section class="card panel page-section">
          <div class="kicker accent">Tema</div>
          <h2 class="display panel-title">Aspetto del player</h2>
          <div class="theme-grid">
            {Object.entries(THEME_PRESETS).map(([id, p]) => (
              <button type="button" class={`theme-tile${theme.preset === id ? ' is-active' : ''}`} aria-pressed={theme.preset === id}
                onClick={() => pickPreset(id)} style={{ background: p.colors.background, color: p.colors.text }}>
                <span class="theme-swatches">{['primary', 'accent', 'surface'].map((k) => <span style={{ background: p.colors[k] }} />)}</span>
                <span class="theme-name">{p.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section class="card panel page-section">
          <div class="kicker">Colori {customized && <button type="button" class="btn-link" onClick={() => setTheme({ colors: {} })}>Ripristina quelli del preset</button>}</div>
          <div class="design-colors">
            {COLOR_KEYS.map((k) => (
              <label class="color-field">
                <input type="color" value={theme.colors[k]} onInput={(e) => { const v = e.currentTarget.value; setTheme({ colors: { ...(raw.colors || {}), [k]: v } }, { coalesce: 'color-' + k }); }} />
                <span><strong>{COLOR_LABELS[k]}</strong><span class="mono">{theme.colors[k]}</span></span>
              </label>
            ))}
          </div>
          <p class="field-hint">Il colore del testo sui pulsanti si sceglie da solo (chiaro o scuro) per restare leggibile.</p>
        </section>

        <section class="card panel page-section">
          <div class="kicker">Caratteri e forme</div>
          <div class="design-fonts">
            {[['font', 'Font del testo', FONT_STACKS], ['headingFont', 'Font dei titoli', HEADING_FONTS], ['radius', 'Angoli', RADIUS_VALUES]].map(([key, label, options]) => (
              <label class="field">
                <span class="field-label">{label}</span>
                <select value={theme[key]} onChange={(e) => setTheme({ [key]: e.currentTarget.value })}>
                  {Object.entries(options).map(([id, o]) => <option value={id}>{o.label}</option>)}
                </select>
              </label>
            ))}
          </div>
          <p class="field-hint">I font «incorporati» vengono copiati nel pacchetto: il corso non scarica nulla da internet.</p>
        </section>

        <section class="card panel page-section">
          <div class="kicker">Logo</div>
          <div class="media-picker">
            <span class={`media-name${theme.logo ? '' : ' is-empty'}`}>{theme.logo || 'Nessun logo'}</span>
            <button type="button" class="btn btn-small" onClick={chooseLogo}>{theme.logo ? 'Sostituisci…' : 'Scegli…'}</button>
            {theme.logo && <button type="button" class="btn btn-small" onClick={() => setTheme({ logo: '' })}>Rimuovi</button>}
          </div>
        </section>

        <section class="card panel page-section">
          <div class="kicker">CSS personalizzato</div>
          <textarea class="code" rows={9} spellcheck={false} value={theme.customCss}
            placeholder={'.rq-block--callout { border-width: 3px; }\n.evidenza { outline: 2px solid var(--rq-accent); }'}
            onInput={(e) => setTheme({ customCss: e.currentTarget.value }, { coalesce: 'custom-css' })} />
          <p class="field-hint">
            Vale per tutto il corso. Per un solo blocco: dagli una «Classe CSS» nelle sue proprietà e usala qui
            (es. <span class="mono">.evidenza</span>), oppure <span class="mono">[data-block-id="…"]</span>. Ogni tipo ha la classe
            <span class="mono"> .rq-block--&lt;tipo&gt;</span>; i colori del tema sono variabili come <span class="mono">var(--rq-primary)</span>.
            Anche il file theme/custom.css nella cartella del corso viene incluso.
          </p>
        </section>
      </div>
      <aside class="design-preview card panel">
        <div class="kicker">Anteprima // Player</div>
        <PlayerFrame windowKey={windowKey} revision={revision} selection={state.selection} className="is-design" />
      </aside>
    </div>
  );
}
