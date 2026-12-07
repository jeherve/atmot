import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

/**
 * Builds AT Mot as a Web Tile (https://webtil.es): `npm run build:tile` writes
 * `dist-tile/`, a directory `atile publish` takes as it is.
 *
 * Everything in a published tile is public and permanent, so the output is an
 * allowlist: the bundle Vite produces, plus the files named here. No public/
 * directory, no source maps. `scripts/check-tile.ts` then checks the result.
 */
const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

const TILE_FILES: Record<string, string> = {
  'manifest.json': 'tile/manifest.json',
  'icon-512.png': 'public/icon-512.png',
  'fonts/OverusedGrotesk-VF.woff2': 'public/fonts/OverusedGrotesk-VF.woff2',
  'fonts/ibm-plex-mono-latin-400.woff2': 'public/fonts/ibm-plex-mono-latin-400.woff2',
  'fonts/ibm-plex-mono-latin-500.woff2': 'public/fonts/ibm-plex-mono-latin-500.woff2',
};

function tileFiles(): Plugin {
  return {
    name: 'atmot-tile-files',
    apply: 'build',
    generateBundle() {
      for (const [fileName, source] of Object.entries(TILE_FILES)) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(fromRoot(source)) });
      }
    },
  };
}

export default defineConfig(({ command }) => ({
  root: fromRoot('tile'),
  // The dev server serves the fonts and icon from public/; the build copies
  // only the files listed above.
  publicDir: command === 'serve' ? fromRoot('public') : false,
  base: './',
  server: { host: '127.0.0.1', port: 12521 },
  build: {
    outDir: fromRoot('dist-tile'),
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
  },
  plugins: [tileFiles()],
}));
