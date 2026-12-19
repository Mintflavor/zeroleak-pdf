import { existsSync, mkdirSync, rmSync, statSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distDir = join(rootDir, 'dist');
const launchKitDir = join(rootDir, 'launch-kit');
const zipPath = join(launchKitDir, 'deploy-ready-zeroleak-pdf.zip');

if (!existsSync(distDir) || readdirSync(distDir).length === 0) {
  console.error('[package-release] dist/ is missing or empty. Run `npm run build` first.');
  process.exit(1);
}

mkdirSync(launchKitDir, { recursive: true });
if (existsSync(zipPath)) {
  rmSync(zipPath, { force: true });
}

if (process.platform === 'win32') {
  execFileSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${join(distDir, '*')}' -DestinationPath '${zipPath}' -Force`,
    ],
    { stdio: 'inherit' },
  );
} else {
  execFileSync('zip', ['-r', '-q', zipPath, '.'], { cwd: distDir, stdio: 'inherit' });
}

const sizeBytes = statSync(zipPath).size;
const sizeMb = (sizeBytes / (1024 * 1024)).toFixed(2);
console.log(`[package-release] Created ${zipPath} (${sizeMb} MB, ${sizeBytes} bytes)`);
