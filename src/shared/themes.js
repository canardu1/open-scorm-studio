/**
 * Temi del player. Usato dall'editor (scheda Design) e dall'export (theme.css).
 * I 4 preset vengono dall'app SCORM Random Question Studio.
 */

export const FONT_STACKS = {
  avenir: { label: 'Avenir / Segoe UI', stack: '"Avenir Next", "Segoe UI", system-ui, sans-serif' },
  georgia: { label: 'Georgia Editoriale', stack: 'Georgia, "Times New Roman", serif' },
  verdana: { label: 'Verdana Leggibile', stack: 'Verdana, Geneva, sans-serif' },
  trebuchet: { label: 'Trebuchet Moderna', stack: '"Trebuchet MS", "Segoe UI", sans-serif' },
  mono: { label: 'Mono Tecnica', stack: '"Courier New", Courier, monospace' }
};

export const RADIUS_VALUES = {
  sharp: { label: 'Netti', value: 6 },
  rounded: { label: 'Arrotondati', value: 16 },
  soft: { label: 'Morbidi', value: 24 },
  pill: { label: 'Pill', value: 999 }
};

export const THEME_PRESETS = {
  dark: {
    label: 'Dark',
    font: 'avenir',
    radius: 'rounded',
    colors: { primary: '#ffb320', accent: '#59d4c8', background: '#101217', surface: '#191d24', text: '#f7f2e9' }
  },
  corporate: {
    label: 'Corporate Blue',
    font: 'avenir',
    radius: 'rounded',
    colors: { primary: '#2457d6', accent: '#0f9f8f', background: '#eef3fa', surface: '#ffffff', text: '#172033' }
  },
  academy: {
    label: 'Academy Warm',
    font: 'georgia',
    radius: 'soft',
    colors: { primary: '#8d2f3f', accent: '#c8871e', background: '#f7efe2', surface: '#fffaf0', text: '#2a2119' }
  },
  minimal: {
    label: 'Minimal Light',
    font: 'verdana',
    radius: 'sharp',
    colors: { primary: '#171717', accent: '#6f6f6f', background: '#ffffff', surface: '#f4f4f0', text: '#171717' }
  }
};

export const COLOR_KEYS = ['primary', 'accent', 'background', 'surface', 'text'];

export function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

/** Completa un tema parziale partendo dal preset indicato (predefinito: dark). */
export function normalizeTheme(input = {}) {
  const presetId = THEME_PRESETS[input.preset] ? input.preset : 'dark';
  const base = THEME_PRESETS[presetId];
  const colors = {};
  for (const key of COLOR_KEYS) {
    colors[key] = isHexColor(input.colors?.[key]) ? input.colors[key].toLowerCase() : base.colors[key];
  }
  return {
    preset: presetId,
    font: FONT_STACKS[input.font] ? input.font : base.font,
    radius: RADIUS_VALUES[input.radius] ? input.radius : base.radius,
    logo: typeof input.logo === 'string' ? input.logo : '',
    customCss: typeof input.customCss === 'string' ? input.customCss : '',
    colors
  };
}

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  return { r: parseInt(value.slice(0, 2), 16), g: parseInt(value.slice(2, 4), 16), b: parseInt(value.slice(4, 6), 16) };
}

function rgbToHex({ r, g, b }) {
  return '#' + [r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
}

export function mixColors(a, b, weightA) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex({
    r: x.r * weightA + y.r * (1 - weightA),
    g: x.g * weightA + y.g * (1 - weightA),
    b: x.b * weightA + y.b * (1 - weightA)
  });
}

export function rgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const f = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function bestTextOn(hex) {
  return luminance(hex) > 0.42 ? '#111318' : '#ffffff';
}

/**
 * Variabili CSS del tema. Il player usa solo queste variabili, così cambiare tema
 * non richiede di toccare player.css.
 */
export function buildThemeCss(inputTheme, extraCss = '') {
  const theme = normalizeTheme(inputTheme);
  const { primary, accent, background, surface, text } = theme.colors;
  const radius = RADIUS_VALUES[theme.radius].value;
  const vars = {
    '--rq-primary': primary,
    '--rq-on-primary': bestTextOn(primary),
    '--rq-accent': accent,
    '--rq-on-accent': bestTextOn(accent),
    '--rq-bg': background,
    '--rq-surface': surface,
    '--rq-surface-strong': mixColors(surface, text, 0.92),
    '--rq-recessed': mixColors(background, surface, 0.62),
    '--rq-text': text,
    '--rq-muted': mixColors(text, background, 0.62),
    '--rq-line': rgba(text, 0.16),
    '--rq-primary-soft': rgba(primary, 0.12),
    '--rq-accent-soft': rgba(accent, 0.12),
    '--rq-success': '#3fb760',
    '--rq-success-soft': 'rgba(63, 183, 96, 0.14)',
    '--rq-danger': '#df4b55',
    '--rq-danger-soft': 'rgba(223, 75, 85, 0.14)',
    '--rq-font': FONT_STACKS[theme.font].stack,
    '--rq-radius': Math.min(radius, 28) + 'px',
    '--rq-radius-small': (radius >= 999 ? 999 : Math.max(6, radius - 4)) + 'px'
  };
  const body = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`).join('\n') +
    `\n  color-scheme: ${luminance(background) < 0.3 ? 'dark' : 'light'};`;
  const custom = [theme.customCss, extraCss].filter((css) => css && css.trim()).join('\n\n');
  return `/* Tema generato da RQ Studio. Vedi RUNTIME-LICENSE.txt (LICENSE-output-exception). */
:root {
${body}
}
${custom ? '\n/* CSS personalizzato del corso */\n' + custom + '\n' : ''}`;
}
