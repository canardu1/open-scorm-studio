/**
 * Crea il bundle del player (un solo file JavaScript classico, niente moduli ES):
 * così il pacchetto funziona negli LMS e anche aperto da file:// nell'export HTML.
 */
import { build } from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EMBEDDED_FONTS } from '../src/shared/themes.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'build', 'player');

await fs.mkdir(out, { recursive: true });
await build({
  entryPoints: [path.join(root, 'src/player/main.js')],
  outfile: path.join(out, 'player.js'),
  bundle: true,
  format: 'iife',
  // ES2017: Chrome 61+, Firefox 60+, Safari 11+, Edge 79+ (anche iOS di qualche anno fa)
  target: ['es2017'],
  legalComments: 'inline',
  banner: {
    js: '/*! Open SCORM Studio player. Copyright (C) 2026 canardu1. GPLv3 con Output Exception: vedi RUNTIME-LICENSE.txt (LICENSE-output-exception). Conserva questa nota. */'
  },
  minify: false,
  logLevel: 'warning'
});
for (const file of ['player.html', 'player.css']) {
  await fs.copyFile(path.join(root, 'src/player', file), path.join(out, file));
}
// Pagina del Test SCORM dell'editor (non va nei pacchetti).
await build({
  entryPoints: [path.join(root, 'src/fake-lms/host.js')],
  outfile: path.join(out, 'lms-host.js'),
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  logLevel: 'warning'
});
// Font incorporabili nei pacchetti: l'export copia solo quelli usati dal tema.
await fs.mkdir(path.join(out, 'fonts'), { recursive: true });
for (const font of Object.values(EMBEDDED_FONTS)) {
  for (const { file } of font.files) {
    await fs.copyFile(path.join(root, 'node_modules', font.source, file), path.join(out, 'fonts', file));
  }
}
console.log('Player creato in build/player/');
