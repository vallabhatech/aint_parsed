import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const output = resolve(root, 'dist');
const required = ['index.html', 'app.css', 'app.js', 'app-core.mjs', 'collection.mjs', 'assets'];
for (const path of required) {
  if (!existsSync(resolve(root, path))) throw new Error(`Build input is missing: ${path}`);
}

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const path of required) cpSync(resolve(root, path), resolve(output, path), { recursive: true });
console.log(`Built ${required.length} app inputs into dist/.`);
