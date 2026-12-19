import { cpSync, existsSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const pdfjsDir = join(rootDir, 'node_modules', 'pdfjs-dist');
const targetBase = join(rootDir, 'public', 'pdfjs');

const folders = ['cmaps', 'standard_fonts', 'wasm', 'iccs'];

if (!existsSync(pdfjsDir)) {
  console.error('[copy-pdfjs-assets] node_modules/pdfjs-dist not found. Run npm install first.');
  process.exit(1);
}

mkdirSync(targetBase, { recursive: true });

for (const folder of folders) {
  const src = join(pdfjsDir, folder);
  const dest = join(targetBase, folder);
  if (!existsSync(src)) {
    console.error(`[copy-pdfjs-assets] Missing source directory: ${src}`);
    process.exit(1);
  }
  const srcCount = readdirSync(src).length;
  const destCount = existsSync(dest) ? readdirSync(dest).length : -1;
  if (srcCount === destCount) {
    continue;
  }
  if (existsSync(dest)) {
    rmSync(dest, { recursive: true, force: true });
  }
  cpSync(src, dest, { recursive: true });
  console.log(`[copy-pdfjs-assets] Copied ${folder} (${srcCount} items) -> ${dest}`);
}
