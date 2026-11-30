// Bundles src/shared (year detection, roles, validation, PDF template, QR encoder, curriculum)
// together with apps-script/server.js into the single paste-able apps-script/Code.gs.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const res = await build({
  entryPoints: ['src/shared/gs-entry.ts'],
  bundle: true,
  format: 'iife',
  globalName: 'Core',
  target: 'es2019',
  platform: 'neutral',
  mainFields: ['main', 'module'],
  write: false,
  legalComments: 'inline',
  charset: 'utf8',
});
const core = res.outputFiles[0].text.replace(/^var Core = /, 'var Core = ');
const server = readFileSync('apps-script/server.js', 'utf8');
const banner = `/**
 * RGUKT Ongole - Semester Registration : Google Apps Script backend
 * ------------------------------------------------------------------
 * GENERATED FILE - edit apps-script/server.js or src/shared/* and run \`npm run build:gs\`.
 * Paste this whole file into Code.gs of an Apps Script project owned by dataongole@gmail.com.
 * No secrets live in this file: they are kept in Project Settings > Script Properties.
 */
`;
writeFileSync(
  'apps-script/Code.gs',
  banner + '\n// ===== BEGIN SHARED CORE (generated from src/shared) =====\n' + core + '// ===== END SHARED CORE =====\n\n' + server,
);
console.log('apps-script/Code.gs written (' + Math.round((banner.length + core.length + server.length) / 1024) + ' KB)');
