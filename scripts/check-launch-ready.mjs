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

// 1. Check legal placeholders ([REPLACE BEFORE LAUNCH]) in source HTML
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

// 2. Check monetization / Public Beta configuration
const monetizationRaw = readText('src/config/monetization.ts') || '';
const extract = (key) => {
  const m = monetizationRaw.match(new RegExp(`${key}:\\s*('([^']*)'|true|false)`));
  if (!m) return '';
  return m[2] !== undefined ? m[2] : m[1];
};

const provider = extract('provider');
const billingPaused = extract('billingPaused');
const envSiteUrl = (process.env.VITE_SITE_URL || '').trim().replace(/\/$/, '');
const fallbackSiteMatch = monetizationRaw.match(/siteUrl:\s*\(env\.VITE_SITE_URL\s*\|\|\s*'([^']+)'\)/);
const siteUrl = (envSiteUrl || extract('siteUrl') || fallbackSiteMatch?.[1] || '').replace(/\/$/, '');
const checkoutLifetime = extract('checkoutUrlLifetime');
const checkoutMonthly = extract('checkoutUrlMonthly');
const orgId = extract('polarOrganizationId');
const benLifetime = extract('polarBenefitIdLifetime');
const benMonthly = extract('polarBenefitIdMonthly');
const useSandbox = extract('polarUseSandbox');
const adsenseId = extract('adsenseClientId');

if (billingPaused === 'true') {
  record(
    'PASS',
    'Monetization / Beta mode',
    `Public Beta mode (billingPaused=true; free 3-page tier active, Pro Coming Soon, siteUrl=${siteUrl}).`,
  );
} else if (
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

// 3. Built dist/ verification
const requiredDistFiles = [
  'dist/.nojekyll',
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
  record('PASS', 'Production build artifacts (dist/)', `All ${requiredDistFiles.length} required routes, .nojekyll, and manifests present.`);
}

// 4. Domain consistency & unresolved build template tokens in dist/
const distDomainTargets = [
  'dist/sitemap.xml',
  'dist/robots.txt',
  'dist/index.html',
  'dist/studio/index.html',
  'dist/ko/index.html',
  'dist/metadata-stripper/index.html',
  'dist/privacy-proof/index.html',
];
const mismatchedDomains = [];
for (const rel of distDomainTargets) {
  const txt = readText(rel);
  if (txt !== null && siteUrl && !txt.includes(siteUrl)) {
    mismatchedDomains.push(rel);
  }
}
if (mismatchedDomains.length > 0) {
  record(
    'BLOCKER',
    'Built domain consistency',
    `Built files missing siteUrl (${siteUrl}): ${mismatchedDomains.join(', ')}`,
  );
} else {
  record('PASS', 'Built domain consistency', `All built SEO/sitemap files reference ${siteUrl}.`);
}

const htmlOutputs = [
  'dist/index.html',
  'dist/studio/index.html',
  'dist/ko/index.html',
  'dist/metadata-stripper/index.html',
  'dist/privacy-proof/index.html',
  'dist/privacy.html',
  'dist/terms.html',
  'dist/licenses.html',
];
const unresolvedTokens = [];
for (const rel of htmlOutputs) {
  const txt = readText(rel) || '';
  if (
    txt.includes('__SITE_URL__') ||
    txt.includes('__GITHUB_REPO_URL__') ||
    txt.includes('__GITHUB_ISSUES_URL__') ||
    txt.includes('__CSP_META__') ||
    txt.includes('__GSC_META__') ||
    txt.includes('__GA4_HEAD__')
  ) {
    unresolvedTokens.push(rel);
  }
}
if (unresolvedTokens.length > 0) {
  record('BLOCKER', 'HTML template token resolution', `Unresolved tokens in: ${unresolvedTokens.join(', ')}`);
} else {
  record('PASS', 'HTML template token resolution', 'All build-time placeholders resolved cleanly.');
}

// 5. Studio <meta> CSP enforcement & AdSense guard
const studioHtml = readText('dist/studio/index.html') || '';
const koHtml = readText('dist/ko/index.html') || '';
const hasStudioMetaCsp =
  studioHtml.includes('http-equiv="Content-Security-Policy"') &&
  studioHtml.includes("connect-src 'self'") &&
  koHtml.includes('http-equiv="Content-Security-Policy"') &&
  koHtml.includes("connect-src 'self'");

if (hasStudioMetaCsp) {
  record(
    'PASS',
    'Studio <meta> CSP zero-upload lock',
    "Built /studio/ and /ko/ enforce <meta http-equiv=\"Content-Security-Policy\"> with connect-src 'self'.",
  );
} else {
  record(
    'BLOCKER',
    'Studio <meta> CSP zero-upload lock',
    "Built dist/studio/index.html or dist/ko/index.html missing <meta> CSP connect-src 'self'.",
  );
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
