import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = dirname(fileURLToPath(import.meta.url));

function normalizeBase(raw?: string): string {
  if (!raw || !raw.trim()) return '/';
  let b = raw.trim();
  if (!b.startsWith('/')) b = `/${b}`;
  if (!b.endsWith('/')) b = `${b}/`;
  return b;
}

const base = normalizeBase(process.env.VITE_BASE_PATH);
const siteUrl = (process.env.VITE_SITE_URL || 'https://mintflavor.github.io/zeroleak-pdf')
  .trim()
  .replace(/\/$/, '');
const githubRepoUrl = (
  process.env.VITE_GITHUB_REPO_URL || 'https://github.com/Mintflavor/zeroleak-pdf'
).trim();
const githubIssuesUrl = (
  process.env.VITE_GITHUB_ISSUES_URL || `${githubRepoUrl.replace(/\/$/, '')}/issues`
).trim();
const rawGa4 = (process.env.VITE_GA4_MEASUREMENT_ID || 'G-ZBGSQK92H8').trim();
const ga4Id = /^G-[A-Z0-9]+$/i.test(rawGa4) ? rawGa4.toUpperCase() : '';
const gscToken = (process.env.VITE_GSC_VERIFICATION || '1rPpMdpYM--sPQUXBWkubDg5Vfjq08P1p7gsqjMDIRc')
  .trim()
  .replace(/[^A-Za-z0-9_-]/g, '');

function rewriteRootPaths(html: string, basePath: string): string {
  if (basePath === '/') return html;
  const prefix = (relPath: string) => {
    const normalized = `/${relPath.replace(/^\/+/, '')}`;
    if (normalized.startsWith(basePath)) return normalized;
    return `${basePath}${normalized.slice(1)}`;
  };
  let out = html.replace(
    /\b(href|src|data-icon-base)=["']\/(?!\/)([^"']*)["']/g,
    (_m, attr: string, rest: string) => `${attr}="${prefix(rest)}"`,
  );
  out = out.replace(
    /(property=["']og:image["']\s+content=["'])\/(?!\/)([^"']*)(["'])/g,
    (_m, pre: string, rest: string, suf: string) => `${pre}${prefix(rest)}${suf}`,
  );
  return out;
}

function buildCspContent(routeKind: 'landing' | 'studio' | 'legal' | 'proof', ga4InitHash?: string): string {
  if (routeKind === 'studio') {
    return [
      "default-src 'self'",
      "script-src 'self' 'wasm-unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "worker-src 'self' blob:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; ') + ';';
  }
  if (routeKind === 'proof') {
    return [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; ') + ';';
  }
  if (routeKind === 'legal') {
    return [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; ') + ';';
  }

  // Landing page (/)
  const scriptSrc = [
    "'self'",
    "'wasm-unsafe-eval'",
    "'sha256-tLacyvDXM7iOBdrKicHZHGDOpIjXw5dTwO25l/lTFaI='",
    "'sha256-1bYHHe3SE5ji7T/2HhIPPaOd3hoICy83QpaTDL+iRYk='",
  ];
  const imgSrc = ["'self'", 'data:', 'blob:'];
  const connectSrc = ["'self'"];

  if (ga4InitHash) {
    scriptSrc.push('https://www.googletagmanager.com', `'sha256-${ga4InitHash}'`);
    imgSrc.push(
      'https://www.google-analytics.com',
      'https://*.google-analytics.com',
      'https://analytics.google.com',
      'https://*.googletagmanager.com',
    );
    connectSrc.push(
      'https://www.google-analytics.com',
      'https://*.google-analytics.com',
      'https://analytics.google.com',
      'https://*.analytics.google.com',
      'https://*.googletagmanager.com',
    );
  }

  return [
    "default-src 'self'",
    `script-src ${scriptSrc.join(' ')}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    `img-src ${imgSrc.join(' ')}`,
    "font-src 'self' data: https://fonts.gstatic.com",
    "worker-src 'self' blob:",
    `connect-src ${connectSrc.join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
  ].join('; ') + ';';
}

function zeroleakPagesPlugin(): Plugin {
  let isBuild = false;
  let outDir = resolve(__dirname, 'dist');

  return {
    name: 'zeroleak-pages-transform',
    configResolved(resolved) {
      isBuild = resolved.command === 'build';
      outDir = resolve(resolved.root, resolved.build.outDir);
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const relFile = ctx.filename ? relative(__dirname, ctx.filename).replace(/\\/g, '/') : '';
        const isLanding = relFile === 'index.html' || (!relFile && ctx.path === '/index.html');
        const isProof = relFile === 'privacy-proof/index.html';
        const isLegal =
          relFile === 'privacy.html' || relFile === 'terms.html' || relFile === 'licenses.html';
        const routeKind = isLanding ? 'landing' : isProof ? 'proof' : isLegal ? 'legal' : 'studio';

        let out = html
          .replaceAll('__SITE_URL__', siteUrl)
          .replaceAll('__GITHUB_REPO_URL__', githubRepoUrl)
          .replaceAll('__GITHUB_ISSUES_URL__', githubIssuesUrl)
          .replace(
            '<!-- canonical URL set when final production hostname is assigned -->',
            `<link rel="canonical" href="${siteUrl}/">`,
          );

        if (isBuild) {
          let ga4InitHash: string | undefined;
          let ga4Snippet = '';
          if (isLanding && ga4Id) {
            const ga4InitCode = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}');`;
            ga4InitHash = createHash('sha256').update(ga4InitCode, 'utf8').digest('base64');
            ga4Snippet = `<script async src="https://www.googletagmanager.com/gtag/js?id=${ga4Id}"></script>\n<script>${ga4InitCode}</script>`;
          }
          const gscTag =
            isLanding && gscToken
              ? `<meta name="google-site-verification" content="${gscToken}">`
              : '';
          const cspTag = `<meta http-equiv="Content-Security-Policy" content="${buildCspContent(routeKind, ga4InitHash)}">`;

          out = out
            .replace('<!-- __CSP_META__ -->', cspTag)
            .replace('<!-- __GSC_META__ -->', gscTag)
            .replace('<!-- __GA4_HEAD__ -->', ga4Snippet);
        } else {
          out = out
            .replace('<!-- __CSP_META__ -->', '')
            .replace('<!-- __GSC_META__ -->', '')
            .replace('<!-- __GA4_HEAD__ -->', '');
        }

        return rewriteRootPaths(out, base);
      },
    },
    closeBundle() {
      if (!isBuild || !existsSync(outDir)) return;

      writeFileSync(join(outDir, '.nojekyll'), '', 'utf8');

      const manifestPath = join(outDir, 'manifest.webmanifest');
      if (existsSync(manifestPath)) {
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
          start_url?: string;
          icons?: Array<{ src: string; sizes?: string; type?: string }>;
        };
        manifest.start_url = base;
        if (Array.isArray(manifest.icons) && manifest.icons[0]) {
          manifest.icons[0].src = `${base}favicon.svg`;
        }
        writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
      }

      const sitemapPath = join(outDir, 'sitemap.xml');
      if (existsSync(sitemapPath)) {
        const xml = readFileSync(sitemapPath, 'utf8').replaceAll(
          'https://zeroleakpdf.pages.dev',
          siteUrl,
        );
        writeFileSync(sitemapPath, xml, 'utf8');
      }

      const robotsPath = join(outDir, 'robots.txt');
      if (existsSync(robotsPath)) {
        const robots = readFileSync(robotsPath, 'utf8').replace(
          /^Sitemap:\s*.*$/m,
          `Sitemap: ${siteUrl}/sitemap.xml`,
        );
        writeFileSync(robotsPath, robots, 'utf8');
      }
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), zeroleakPagesPlugin()],
  optimizeDeps: {
    esbuildOptions: {
      target: 'esnext',
    },
  },
  build: {
    target: 'esnext',
    assetsDir: '_app',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        studio: resolve(__dirname, 'studio/index.html'),
        ko: resolve(__dirname, 'ko/index.html'),
        metadataStripper: resolve(__dirname, 'metadata-stripper/index.html'),
        privacyProof: resolve(__dirname, 'privacy-proof/index.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        terms: resolve(__dirname, 'terms.html'),
        licenses: resolve(__dirname, 'licenses.html'),
      },
    },
  },
});
