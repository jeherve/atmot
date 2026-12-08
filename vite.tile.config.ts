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

/**
 * Dev server only: a stand-in for the data channel the tile loader serves, so
 * saving through a host can be tried locally. Open the tile with `?host=save`
 * (the host saves), `?host=decline` or `?host=not-allowed`; without `?host` it
 * offers nothing, like a host that cannot save. Never part of the build.
 */
const DEV_HOST = `
const mode = new URLSearchParams(location.search).get('host');
const handlers = [];
const deliver = (payload, ms) => setTimeout(() => handlers.forEach((h) => h(payload)), ms);
export function addDataHandler(h) { handlers.push(h); }
export function listen() {}
export function sendData(payload) {
  console.info('[dev host] received', payload);
  if (!mode) return;
  if (payload.kind === 'hello') deliver({ kind: 'can-save', collections: ['bzh.herve.atmot.result'] }, 200);
  if (payload.kind !== 'write-record') return;
  const { id } = payload;
  deliver({ kind: 'write-record-status', id, state: 'asking' }, 300);
  if (mode === 'save') {
    deliver({ kind: 'write-record-status', id, state: 'saving' }, 1500);
    deliver({ kind: 'write-record-result', id, ok: true, handle: 'player.example' }, 2500);
  } else {
    deliver({ kind: 'write-record-result', id, ok: false, error: mode === 'decline' ? 'declined' : mode }, 1500);
  }
}
`;

function devHost(): Plugin {
  return {
    name: 'atmot-tile-dev-host',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/.well-known/web-tiles/data.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript');
        res.end(DEV_HOST);
      });
    },
  };
}

export default defineConfig(({ command }) => ({
  root: fromRoot('tile'),
  // The dev server serves the fonts and icon from public/; the build copies
  // only the files listed above.
  publicDir: command === 'serve' ? fromRoot('public') : false,
  base: './',
  // tile/index.html loads ../src/tile/main.ts, which the dev server asks for as
  // /src/…, under the root; point that back at the real src/ (the build resolves
  // the path itself).
  resolve: command === 'serve' ? { alias: [{ find: /^\/src\//, replacement: `${fromRoot('src')}/` }] } : {},
  server: { host: '127.0.0.1', port: 12521 },
  build: {
    outDir: fromRoot('dist-tile'),
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
  },
  plugins: [tileFiles(), devHost()],
}));
