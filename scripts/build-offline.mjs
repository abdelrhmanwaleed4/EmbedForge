// Build a standalone HTML release asset. The source site needs no build step.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const dest = resolve(process.argv[2] || 'EmbedForge-Studio.html');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const js = execFileSync('npm', ['exec', '--yes', '--package=esbuild@0.28.2', '--', 'esbuild', 'js/app.js', '--bundle', '--format=iife', '--target=es2022', '--minify'], {cwd: root, encoding: 'utf8'});
const endTag = (tag, source) => source.replace(new RegExp(`</${tag}`, 'gi'), (m) => `<\\/${m.slice(2)}`);
const css = read('css/font-data.css') + '\n' + read('css/app.css');
const sample = read('sample/sample-log.json').replace(/</g, '\\u003c');
const notice = ['LICENSE','FONT-LICENSES.txt'].map(read).join('\n\n');
const html = read('index.html')
  .replace('<!doctype html>', () => `<!doctype html>\n<!--\n${notice}\n-->`)
  .replace('<link rel="stylesheet" href="css/font-data.css">', '')
  .replace('<link rel="stylesheet" href="css/app.css">', () => `<style id="offline-style">${endTag('style', css)}</style>`)
  .replace('<script type="module" src="js/app.js"></script>', () => `<script type="application/json" id="offline-sample">${sample}</script>\n<script>${endTag('script', js)}</script>`);
writeFileSync(dest, html);
console.log(dest);
