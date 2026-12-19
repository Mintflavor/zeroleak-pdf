import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const strictMode = process.argv.includes('--strict');

const results = [];

function record(level, check, detail) {
  results.push({ level, check, detail });
}

function readText(relPath) {
  const full = join(rootDir, relPath);
  return existsSync(full) ? readFileSync(full, 'utf8') : null;
}

// 1. Check legal placeholders ([REPLACE BEFORE LAUNCH])
const legalFiles = ['privacy.html', 'terms.html', 'licenses.html'];
const placeholderHits = [];
for (const rel of legalFiles) {
  const content = readText(rel);
  if (content === null) {
    record('BLOCKER', `Legal page missing: ${rel}`, 'Required legal disclosure file does not exist.');
    continue;
  }
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (line.includes('REPLACE BEFORE LAUNCH')) {
      placeholderHits.push(`${rel}:${idx + 1}`);
    }
  });
}
if (placeholderHits.length > 0) {
  record(
    'BLOCKER',
    'Operator identity & contact placeholders',
    `Still contains [REPLACE BEFORE LAUNCH] in: ${placeholderHits.join(', ')}`,
  );
} else {
  record('PASS', 'Operator identity & contact placeholders', 'No [REPLACE BEFORE LAUNCH] markers remain.');
}

// 2. Check Polar.sh monetization config
const monetizationRaw = readText('src/config/monetization.ts') || '';
const extract = (key) => {
  const m = monetizationRaw.match(new RegExp(`${key}:\\s*('([^']*)'|true|false)`));
  if (!m) return '';
  return m[2] !== undefined ? m[2] : m[1];
};

const provider = extract('provider');
const siteUrl = extract('siteUrl').replace(/\/$/, '');
const checkoutLifetime = extract('checkoutUrlLifetime');
const checkoutMonthly = extract('checkoutUrlMonthly');
const orgId = extract('polarOrganizationId');
const benLifetime = extract('polarBenefitIdLifetime');
const benMonthly = extract('polarBenefitIdMonthly');
const useSandbox = extract('polarUseSandbox');
const adsenseId = extract('adsenseClientId');

if (
  provider === 'polar' &&
  checkoutLifetime.startsWith('https://') &&
  checkoutMonthly.startsWith('https://') &&
  orgId.length > 10 &&
  benLifetime.length > 10 &&
  benMonthly.length > 10 &&
  useSandbox === 'false'
) {
  record('PASS', 'Polar.sh MoR configuration', `Live checkout links + org/benefit IDs configured (${siteUrl}).`);
} else {
  record(
    'BLOCKER',
    'Polar.sh MoR configuration',
    'Verify provider, HTTPS checkout URLs, org/benefit IDs, and polarUseSandbox=false in src/config/monetization.ts.',
  );
}

// 3. Domain consistency check
const domainTargets = [
  'public/sitemap.xml',
  'public/robots.txt',
  'ko/index.html',
  'metadata-stripper/index.html',
  'privacy-proof/index.html',
];
const mismatchedDomains = [];
for (const rel of domainTargets) {
  const txt = readText(rel) || '';
  if (siteUrl && !txt.includes(siteUrl)) {
    mismatchedDomains.push(rel);
  }
}
if (mismatchedDomains.length > 0) {
  record(
    'WARN',
    'Domain consistency',
    `Files missing siteUrl (${siteUrl}): ${mismatchedDomains.join(', ')}`,
  );
} else {
  record('PASS', 'Domain consistency', `All SEO/sitemap files reference ${siteUrl}.`);
}

// 4. CSP parity & AdSense guard
const headersTxt = readText('public/_headers') || '';
const vercelTxt = readText('vercel.json') || '';
const expectedConnect = "connect-src 'self' https://api.polar.sh;";
if (headersTxt.includes(expectedConnect) && vercelTxt.includes(expectedConnect)) {
  record('PASS', 'Strict CSP connect-src parity', 'Both public/_headers and vercel.json restrict connect-src to self + api.polar.sh.');
} else {
  record('WARN', 'Strict CSP connect-src parity', 'Check connect-src alignment between public/_headers and vercel.json.');
}

if (adsenseId) {
  record(
    'WARN',
    'AdSense privacy/CMP check',
    'adsenseClientId is set. Confirm privacy.html, CSP headers, and CMP consent banner are updated before launch.',
  );
} else {
  record('PASS', 'AdSense privacy/CMP check', 'AdSense disabled (0 third-party ad trackers).');
}

// 5. Required dist/ routes
const requiredDistFiles = [
  'dist/index.html',
  'dist/studio/index.html',
  'dist/ko/index.html',
  'dist/metadata-stripper/index.html',
  'dist/privacy-proof/index.html',
  'dist/privacy.html',
  'dist/terms.html',
  'dist/licenses.html',
  'dist/_headers',
  'dist/sitemap.xml',
  'dist/robots.txt',
];
const missingDist = requiredDistFiles.filter((rel) => !existsSync(join(rootDir, rel)));
if (missingDist.length > 0) {
  record('BLOCKER', 'Production build artifacts (dist/)', `Missing: ${missingDist.join(', ')} (run npm run build).`);
} else {
  record('PASS', 'Production build artifacts (dist/)', `All ${requiredDistFiles.length} required routes and headers present.`);
}

// 6. Print report
const blockers = results.filter((r) => r.level === 'BLOCKER');
const warns = results.filter((r) => r.level === 'WARN');

console.log('\n=== ZeroLeak PDF Launch Readiness Check ===');
for (const item of results) {
  const tag = item.level.padEnd(7, ' ');
  console.log(`[${tag}] ${item.check}: ${item.detail}`);
}
console.log(
  `\nSummary: ${results.length - blockers.length - warns.length} PASS, ${warns.length} WARN, ${blockers.length} BLOCKER\n`,
);

if (strictMode && blockers.length > 0) {
  console.error('Strict mode failed: resolve all BLOCKER items before production launch.');
  process.exit(1);
}
