/**
 * Crea l'interfaccia dell'editor in build/editor: un bundle JavaScript (Preact + TipTap),
 * un CSS con i font locali e index.html.
 */
import { build } from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'build', 'editor');
const watch = process.argv.includes('--watch');

await fs.mkdir(out, { recursive: true });
const options = {
  entryPoints: { editor: path.join(root, 'src/editor/main.jsx') },
  outdir: out,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome130'],
  jsx: 'automatic',
  jsxImportSource: 'preact',
  loader: { '.woff2': 'file', '.woff': 'file' },
  assetNames: 'fonts/[name]-[hash]',
  sourcemap: 'linked',
  legalComments: 'linked',
  logLevel: 'warning'
};
await fs.copyFile(path.join(root, 'src/editor/index.html'), path.join(out, 'index.html'));
if (watch) {
  const { context } = await import('esbuild');
  const ctx = await context(options);
  await ctx.watch();
  console.log('Editor in ascolto delle modifiche…');
} else {
  await build(options);
  console.log('Editor creato in build/editor/');
}
