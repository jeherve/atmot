/**
 * check-tile.ts — inspect `dist-tile/` before it can be published.
 *
 * A published tile is public and stays readable after it is deleted, so this
 * refuses an output that holds anything it shouldn't:
 *   - files beyond the expected kinds (source maps, stray JSON, dotfiles);
 *   - URLs (http, https, ws, wss) to hosts the tile has no reason to name: it cannot reach the
 *     network, so another host means network code was bundled by mistake;
 *   - the daily-answer sequence in readable form. The list ships obfuscated
 *     (src/engine/obfuscate.ts); every answer is also in the alphabetical
 *     allowed-guess list, so single words are expected. Their order is the
 *     secret: any three consecutive answers in plain text fail the check.
 *
 * Run by `npm run build:tile`; exits non-zero on the first kind of problem.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { decodeAnswers } from '../src/engine/obfuscate.ts';
import en from '../src/data/words.en.json' with { type: 'json' };
import fr from '../src/data/words.fr.json' with { type: 'json' };

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist-tile');

const ALLOWED_EXTENSIONS = new Set(['.html', '.js', '.css', '.woff2', '.png']);
const TEXT_EXTENSIONS = new Set(['.html', '.js', '.css', '.json']);
/** The site the tile links to, Bluesky's composer, and the word-list sources cited in the data. */
const ALLOWED_HOSTS = new Set(['atmot.herve.bzh', 'bsky.app', 'github.com']);
const RUN = 3;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const problems: string[] = [];
const files = walk(OUT).map((path) => ({ path, rel: relative(OUT, path) }));

for (const { rel } of files) {
  const ext = extname(rel);
  if (rel.split('/').some((part) => part.startsWith('.'))) problems.push(`dotfile: ${rel}`);
  else if (rel === 'manifest.json') continue;
  else if (!ALLOWED_EXTENSIONS.has(ext)) problems.push(`unexpected file: ${rel}`);
}
if (!files.some((f) => f.rel === 'index.html')) problems.push('index.html is missing');

const manifestPath = join(OUT, 'manifest.json');
const manifest = (existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}) as {
  name?: string;
  description?: string;
  icons?: Array<{ src: string }>;
};
if (!existsSync(manifestPath)) problems.push('manifest.json is missing');
if (!manifest.name) problems.push('manifest.json has no name');
if (!manifest.description) problems.push('manifest.json has no description');
for (const icon of manifest.icons ?? []) {
  if (!files.some((f) => `/${f.rel}` === icon.src)) problems.push(`manifest icon not in tile: ${icon.src}`);
}

const texts = files
  .filter((f) => TEXT_EXTENSIONS.has(extname(f.rel)))
  .map((f) => ({ rel: f.rel, text: readFileSync(f.path, 'utf8') }));

for (const { rel, text } of texts) {
  for (const match of text.matchAll(/(?:https?|wss?):\/\/([a-z0-9.-]+)/gi)) {
    const host = match[1]!.toLowerCase();
    if (!ALLOWED_HOSTS.has(host)) problems.push(`${rel} names an unexpected host: ${host}`);
  }
}

for (const data of [en, fr]) {
  const answers = decodeAnswers(data.answersEnc);
  for (let i = 0; i + RUN <= answers.length; i++) {
    const run = answers.slice(i, i + RUN);
    // Any separator, including none: a concatenated list reads just as easily.
    const pattern = new RegExp(run.join('[^A-Za-z]{0,8}'), 'i');
    const hit = texts.find(({ text }) => pattern.test(text));
    if (hit) {
      problems.push(`${hit.rel} holds ${data.lang} answers #${i + 1}–${i + RUN} in readable order`);
      break;
    }
  }
}

if (problems.length) {
  console.error(`dist-tile is not safe to publish:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`dist-tile ok: ${files.length} files, no readable answer sequence, no unexpected hosts.`);
