/** Scheda Design: preset, colori, font, angoli, logo e CSS del corso, con l'anteprima accanto. */
import * as cmd from '../model/commands.js';
import { THEME_PRESETS, FONT_STACKS, HEADING_FONTS, RADIUS_VALUES, COLOR_KEYS, normalizeTheme, isHexColor } from '../../shared/themes.js';
import { PlayerFrame } from './RightColumn.jsx';
import { _ } from '../../shared/ui-i18n.js';

/** Testo tradotto con frammenti di codice: i segnaposto {nome} diventano <span class="mono">. */
const withCode = (text, codes) => text.split(/(\{\w+\})/).map((part) => {
  const code = codes[part.slice(1, -1)];
  return /^\{\w+\}$/.test(part) && code !== undefined ? <span class="mono">{code}</span> : part;
});

const COLOR_LABELS = { primary: 'Primario', accent: 'Accento', background: 'Sfondo', surface: 'Superfici', text: 'Testo' };

export function DesignTab({ store, state, windowKey, revision }) {
  const raw = state.project.course.theme || {};
  const theme = normalizeTheme(raw);
  const setTheme = (patch, opts) => store.apply((p) => cmd.setCourseField(p, ['theme'], { ...p.course.theme, ...patch }), opts);
  // Un preset riparte dai suoi valori: colori, font e angoli personalizzati si azzerano. Logo e CSS restano.
  const pickPreset = (id) => store.apply((p) => cmd.setCourseField(p, ['theme'], { preset: id, logo: p.course.theme?.logo || '', customCss: p.course.theme?.customCss || '', headingFont: p.course.theme?.headingFont }));
  const chooseLogo = async () => {
    const rel = await window.rq.importMedia({ accept: ['png', 'jpg', 'jpeg', 'svg', 'webp'], title: _('Scegli il logo') });
    if (rel) setTheme({ logo: rel });
  };
  const preset = THEME_PRESETS[theme.preset];
  const customized = COLOR_KEYS.some((k) => isHexColor(raw.colors?.[k]) && raw.colors[k].toLowerCase() !== preset.colors[k]);
  return (
    <div class="page design-page">
      <div class="design-controls">
        <section class="card panel page-section">
          <div class="kicker accent">{_('Tema')}</div>
          <h2 class="display panel-title">{_('Aspetto del player')}</h2>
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
          <div class="kicker">{_('Colori')} {customized && <button type="button" class="btn-link" onClick={() => setTheme({ colors: {} })}>{_('Ripristina quelli del preset')}</button>}</div>
          <div class="design-colors">
            {COLOR_KEYS.map((k) => { const label = COLOR_LABELS[k]; return (
              <label class="color-field">
                <input type="color" value={theme.colors[k]} onInput={(e) => { const v = e.currentTarget.value; setTheme({ colors: { ...(raw.colors || {}), [k]: v } }, { coalesce: 'color-' + k }); }} />
                <span><strong>{_(label)}</strong><span class="mono">{theme.colors[k]}</span></span>
              </label>
            ); })}
          </div>
          <p class="field-hint">{_('Il colore del testo sui pulsanti si sceglie da solo (chiaro o scuro) per restare leggibile.')}</p>
        </section>

        <section class="card panel page-section">
          <div class="kicker">{_('Caratteri e forme')}</div>
          <div class="design-fonts">
            {[['font', 'Font del testo', FONT_STACKS], ['headingFont', 'Font dei titoli', HEADING_FONTS], ['radius', 'Angoli', RADIUS_VALUES]].map(([key, label, options]) => (
              <label class="field">
                <span class="field-label">{_(label)}</span>
                <select value={theme[key]} onChange={(e) => setTheme({ [key]: e.currentTarget.value })}>
                  {Object.entries(options).map(([id, o]) => <option value={id}>{_(o.label)}</option>)}
                </select>
              </label>
            ))}
          </div>
          <p class="field-hint">{_('I font «incorporati» vengono copiati nel pacchetto: il corso non scarica nulla da internet.')}</p>
        </section>

        <section class="card panel page-section">
          <div class="kicker">{_('Logo')}</div>
          <div class="media-picker">
            <span class={`media-name${theme.logo ? '' : ' is-empty'}`}>{theme.logo || _('Nessun logo')}</span>
            <button type="button" class="btn btn-small" onClick={chooseLogo}>{theme.logo ? _('Sostituisci…') : _('Scegli…')}</button>
            {theme.logo && <button type="button" class="btn btn-small" onClick={() => setTheme({ logo: '' })}>{_('Rimuovi')}</button>}
          </div>
        </section>

        <section class="card panel page-section">
          <div class="kicker">{_('CSS personalizzato')}</div>
          <textarea class="code" rows={9} spellcheck={false} value={theme.customCss}
            placeholder={'.oss-block--callout { border-width: 3px; }\n.evidenza { outline: 2px solid var(--oss-accent); }'}
            onInput={(e) => setTheme({ customCss: e.currentTarget.value }, { coalesce: 'custom-css' })} />
          <p class="field-hint">
            {withCode(_('Vale per tutto il corso. Per un solo blocco: dagli una «Classe CSS» nelle sue proprietà e usala qui (es. {example}), oppure {selector}. Ogni tipo ha la classe {typeClass}; i colori del tema sono variabili come {variable}. Anche il file theme/custom.css nella cartella del corso viene incluso.'), {
              example: '.evidenza', selector: '[data-block-id="…"]', typeClass: _('.oss-block--<tipo>'), variable: 'var(--oss-primary)'
            })}
          </p>
        </section>
      </div>
      <aside class="design-preview card panel">
        <div class="kicker">{_('Anteprima // Player')}</div>
        <PlayerFrame windowKey={windowKey} revision={revision} selection={state.selection} className="is-design" />
      </aside>
    </div>
  );
}
