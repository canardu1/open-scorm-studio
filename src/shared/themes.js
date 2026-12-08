/**
 * Temi del player. Usato dall'editor (scheda Design) e dall'export (theme.css).
 * I 4 preset vengono dall'app SCORM Random Question Studio.
 */

export const FONT_STACKS = {
  avenir: { label: 'Avenir / Segoe UI', stack: '"Avenir Next", "Segoe UI", system-ui, sans-serif' },
  georgia: { label: 'Georgia Editoriale', stack: 'Georgia, "Times New Roman", serif' },
  verdana: { label: 'Verdana Leggibile', stack: 'Verdana, Geneva, sans-serif' },
  trebuchet: { label: 'Trebuchet Moderna', stack: '"Trebuchet MS", "Segoe UI", sans-serif' },
  mono: { label: 'Mono Tecnica', stack: '"Courier New", Courier, monospace' },
  inter: { label: 'Inter (incorporato)', stack: '"RQ Inter", "Avenir Next", "Segoe UI", system-ui, sans-serif', embedded: 'inter' }
};

/** Font dei titoli (lezioni, corso, punteggi). «same» usa il font del testo. */
export const HEADING_FONTS = {
  same: { label: 'Come il testo', stack: '', weight: 900 },
  archivo: { label: 'Archivo Black (incorporato)', stack: '"RQ Archivo Black", "Arial Black", system-ui, sans-serif', weight: 400, embedded: 'archivo' },
  georgia: { label: 'Georgia', stack: 'Georgia, "Times New Roman", serif', weight: 700 }
};

const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';

/**
 * Font incorporati nel pacchetto (licenza OFL): finiscono in fonts/ solo se il tema li usa,
 * così il corso non scarica nulla da internet. `source` è la cartella in node_modules.
 */
export const EMBEDDED_FONTS = {
  inter: {
    family: 'RQ Inter',
    weight: '100 900',
    source: '@fontsource-variable/inter/files',
    files: [{ file: 'inter-latin-wght-normal.woff2', range: LATIN }, { file: 'inter-latin-ext-wght-normal.woff2', range: LATIN_EXT }]
  },
  archivo: {
    family: 'RQ Archivo Black',
    weight: '400',
    source: '@fontsource/archivo-black/files',
    files: [{ file: 'archivo-black-latin-400-normal.woff2', range: LATIN }, { file: 'archivo-black-latin-ext-400-normal.woff2', range: LATIN_EXT }]
  }
};

/** Font incorporati usati dal tema: [{ id, family, weight, files }] */
export function usedEmbeddedFonts(inputTheme) {
  const theme = normalizeTheme(inputTheme);
  const ids = [FONT_STACKS[theme.font].embedded, HEADING_FONTS[theme.headingFont].embedded].filter(Boolean);
  return [...new Set(ids)].map((id) => ({ id, ...EMBEDDED_FONTS[id] }));
}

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
    headingFont: HEADING_FONTS[input.headingFont] ? input.headingFont : 'same',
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
export function buildThemeCss(inputTheme, extraCss = '', { fontBase = 'fonts/' } = {}) {
  const theme = normalizeTheme(inputTheme);
  const heading = HEADING_FONTS[theme.headingFont];
  const { primary, accent, background, surface, text } = theme.colors;
  const radius = RADIUS_VALUES[theme.radius].value;
  const vars = {
    '--oss-primary': primary,
    '--oss-on-primary': bestTextOn(primary),
    '--oss-accent': accent,
    '--oss-on-accent': bestTextOn(accent),
    '--oss-bg': background,
    '--oss-surface': surface,
    '--oss-surface-strong': mixColors(surface, text, 0.92),
    '--oss-recessed': mixColors(background, surface, 0.62),
    '--oss-text': text,
    '--oss-muted': mixColors(text, background, 0.62),
    '--oss-line': rgba(text, 0.16),
    '--oss-primary-soft': rgba(primary, 0.12),
    '--oss-accent-soft': rgba(accent, 0.12),
    '--oss-success': '#3fb760',
    '--oss-success-soft': 'rgba(63, 183, 96, 0.14)',
    '--oss-danger': '#df4b55',
    '--oss-danger-soft': 'rgba(223, 75, 85, 0.14)',
    '--oss-font': FONT_STACKS[theme.font].stack,
    '--oss-heading-font': heading.stack || FONT_STACKS[theme.font].stack,
    '--oss-heading-weight': String(heading.weight),
    '--oss-radius': Math.min(radius, 28) + 'px',
    '--oss-radius-small': (radius >= 999 ? 999 : Math.max(6, radius - 4)) + 'px',
    // Video, immagini e riquadri di testo: con «Pill» un raggio di 999px taglierebbe i bordi.
    '--oss-radius-media': Math.min(Math.max(6, radius - 4), 20) + 'px'
  };
  const body = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`).join('\n') +
    `\n  color-scheme: ${luminance(background) < 0.3 ? 'dark' : 'light'};`;
  const custom = [theme.customCss, extraCss].filter((css) => css && css.trim()).join('\n\n');
  const faces = usedEmbeddedFonts(theme).flatMap((font) => font.files.map((f) =>
    `@font-face {\n  font-family: "${font.family}";\n  font-style: normal;\n  font-display: swap;\n  font-weight: ${font.weight};\n  src: url("${fontBase}${f.file}") format("woff2");\n  unicode-range: ${f.range};\n}\n`)).join('');
  return `/* Tema generato da Open SCORM Studio. Vedi RUNTIME-LICENSE.txt (LICENSE-output-exception). */
${faces}:root {
${body}
}
${custom ? '\n/* CSS personalizzato del corso */\n' + custom + '\n' : ''}`;
}
