import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = path => readFileSync(path, 'utf8');
const files = { html: 'static/index.html', css: 'static/style.css', script: 'static/app.js' };
const assets = Object.entries(files).map(([key, path]) => 'const ' + key + ' = ' + JSON.stringify(read(path)) + ';').join('\n');
const settings = 'const settings = ' + JSON.stringify(JSON.parse(read('settings.json'))) + ';';
mkdirSync('dist/server', { recursive: true });
writeFileSync('dist/server/index.js', assets + '\n' + settings + '\n' + read('worker.mjs').replace(/^import .* from '\.\/assets\.js';\r?\n/, ''));
