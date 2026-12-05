import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const files = ['app.js', 'app-core.mjs', ...readdirSync('scripts').filter((file) => file.endsWith('.mjs')).map((file) => `scripts/${file}`), ...readdirSync('tests').filter((file) => file.endsWith('.mjs')).map((file) => `tests/${file}`)];
for (const file of files) execFileSync(process.execPath, ['--check', resolve(file)], { stdio: 'inherit' });
console.log(`JavaScript syntax is clean (${files.length} files).`);
