import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distDir = join(rootDir, 'dist');
const screenshotDir = process.env.VERIFY_SCREENSHOT_DIR
  ? resolve(process.env.VERIFY_SCREENSHOT_DIR)
  : join(rootDir, '.verify-artifacts');

function normalizeBasePath(raw) {
  if (!raw || !raw.trim()) return '/';
  let b = raw.trim();
  if (!b.startsWith('/')) b = `/${b}`;
  if (!b.endsWith('/')) b = `${b}/`;
  return b;
}

const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);

function resolveChromePath() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
        ]
      : process.platform === 'darwin'
        ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
        : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];

  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) return candidate;
  }
  throw new Error('Chrome/Chromium executable not found. Set CHROME_PATH environment variable.');
}

function readMonetizationConfigFlags() {
  const configPath = join(rootDir, 'src', 'config', 'monetization.ts');
  const text = readFileSync(configPath, 'utf8');
  const billingPausedMatch = text.match(/billingPaused:\s*(true|false)/);
  const lifetimeMatch = text.match(/checkoutUrlLifetime:\s*'([^']+)'/);
  return {
    billingPaused: billingPausedMatch ? billingPausedMatch[1] === 'true' : false,
    checkoutUrlLifetime: lifetimeMatch ? lifetimeMatch[1] : '',
  };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream',
  '.ttf': 'font/ttf',
  '.icc': 'application/vnd.iccprofile',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};

function startStaticServer(port) {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      if (!urlPath.startsWith(basePath)) {
        res.writeHead(404);
        res.end('Not Found (outside basePath)');
        return;
      }
      const relPath = urlPath.slice(basePath.length);
      let filePath = join(distDir, relPath === '' ? 'index.html' : relPath);
      if (existsSync(filePath) && !extname(filePath)) {
        filePath = join(filePath, 'index.html');
      }
      if (!existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = extname(filePath);
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      });
      res.end(readFileSync(filePath));
    });
    server.listen(port, '127.0.0.1', () => resolveServer(server));
  });
}

async function waitForDevTools(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((item) => item.type === 'page' && item.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // Retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Timed out waiting for headless Chrome DevTools');
}

function createCdpClient(wsUrl) {
  return new Promise((resolveClient, rejectClient) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const listeners = new Map();

    ws.addEventListener('open', () => {
      resolveClient({
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((resolveCmd, rejectCmd) => {
            pending.set(id, { resolve: resolveCmd, reject: rejectCmd });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        on(event, fn) {
          if (!listeners.has(event)) listeners.set(event, []);
          listeners.get(event).push(fn);
        },
        close() {
          ws.close();
        },
      });
    });

    ws.addEventListener('error', rejectClient);
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        for (const fn of listeners.get(msg.method)) fn(msg.params);
      }
    });
  });
}

async function waitForSelector(cdp, selector, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await cdp.send('Runtime.evaluate', {
      expression: `Boolean(document.querySelector(${JSON.stringify(selector)}))`,
      returnByValue: true,
    });
    if (res.result?.value === true) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for selector: ${selector}`);
}

async function run() {
  if (!existsSync(distDir)) {
    throw new Error('dist/ not found. Run npm run build first.');
  }
  const landingIndexPath = join(distDir, 'index.html');
  const hasLandingGa4 =
    existsSync(landingIndexPath) &&
    readFileSync(landingIndexPath, 'utf8').includes('https://www.googletagmanager.com/gtag/js?id=');
  mkdirSync(screenshotDir, { recursive: true });

  const cdpPort = 9229;
  const userDataDir = mkdtempSync(join(process.env.TEMP || 'C:\\Windows\\Temp', 'zlpdf-chrome-'));
  const server = await startStaticServer(0);
  const serverPort = server.address().port;
  const originUrl = `http://127.0.0.1:${serverPort}`;
  const baseUrl = `${originUrl}${basePath}`;

  const chromePath = resolveChromePath();
  const { billingPaused, checkoutUrlLifetime } = readMonetizationConfigFlags();
  const chromeProc = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1440,900',
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let cdp = null;
  try {
    const wsUrl = await waitForDevTools(cdpPort);
    cdp = await createCdpClient(wsUrl);

    await cdp.send('Page.enable');
    await cdp.send('Network.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const requestedUrls = [];
    const failedResponses = [];
    const consoleErrors = [];
    const exceptions = [];

    cdp.on('Network.requestWillBeSent', (params) => {
      requestedUrls.push(params.request.url);
    });
    cdp.on('Network.responseReceived', (params) => {
      if (params.response.url.startsWith(originUrl) && params.response.status >= 400) {
        failedResponses.push(`${params.response.status} ${params.response.url}`);
      }
    });
    cdp.on('Runtime.consoleAPICalled', (params) => {
      if (params.type === 'error') {
        consoleErrors.push(params.args.map((a) => a.value || a.description).join(' '));
      }
    });
    cdp.on('Runtime.exceptionThrown', (params) => {
      exceptions.push(params.exceptionDetails?.text || 'Unknown exception');
    });

    // 1. Load English landing page
    await cdp.send('Page.navigate', { url: baseUrl });
    await waitForSelector(cdp, `a[href="${basePath}studio/"]`);
    await new Promise((r) => setTimeout(r, 500));

    const landingCtaSelector = billingPaused
      ? `a[href="${basePath}studio/?pricing=1"]`
      : `a[href="${checkoutUrlLifetime}"]`;
    const landingCheck = await cdp.send('Runtime.evaluate', {
      expression: `Boolean(document.querySelector(${JSON.stringify(landingCtaSelector)}))`,
      returnByValue: true,
    });
    if (!landingCheck.result?.value) {
      throw new Error(`Expected landing CTA (${landingCtaSelector}) not found on ${basePath}`);
    }

    const isAllowedLandingGa4 = (u) => {
      if (!hasLandingGa4) return false;
      try {
        const { hostname } = new URL(u);
        return /(^|\.)(googletagmanager\.com|google-analytics\.com|analytics\.google\.com)$/.test(
          hostname,
        );
      } catch {
        return false;
      }
    };

    const landingExternal = requestedUrls.filter(
      (u) =>
        !u.startsWith(originUrl) &&
        !u.startsWith('blob:') &&
        !u.startsWith('data:') &&
        u !== 'about:blank' &&
        !u.startsWith('https://fonts.googleapis.com/') &&
        !u.startsWith('https://fonts.gstatic.com/') &&
        !isAllowedLandingGa4(u),
    );
    if (landingExternal.length > 0) {
      throw new Error(`Unexpected external requests on ${basePath}: ${landingExternal.join(', ')}`);
    }

    const landingShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(screenshotDir, 'verify-landing.png'), Buffer.from(landingShot.data, 'base64'));

    // 2. Navigate to /studio/ and assert strictly zero external requests from studio onward
    requestedUrls.length = 0;
    await cdp.send('Page.navigate', { url: `${baseUrl}studio/` });
    await waitForSelector(cdp, '[data-testid="load-sample-btn"]');
    await new Promise((r) => setTimeout(r, 400));

    // Check Beta Coming Soon modal when billingPaused is enabled
    if (billingPaused) {
      await cdp.send('Runtime.evaluate', {
        expression: `document.querySelector('[data-testid="open-pricing-btn"]').click()`,
      });
      await waitForSelector(cdp, '[data-testid="beta-coming-soon-banner"]');
      await cdp.send('Runtime.evaluate', {
        expression: `document.querySelector('[data-testid="close-pricing-btn"]').click()`,
      });
      await new Promise((r) => setTimeout(r, 200));
    }

    // 3. Click 4-page sample PDF button
    await cdp.send('Runtime.evaluate', {
      expression: `document.querySelector('[data-testid="load-sample-btn"]').click()`,
    });
    await waitForSelector(cdp, '[data-testid="active-matches-count"]', 20000);
    await new Promise((r) => setTimeout(r, 800));

    const matchesRes = await cdp.send('Runtime.evaluate', {
      expression: `document.querySelector('[data-testid="active-matches-count"]').textContent`,
      returnByValue: true,
    });
    const matchText = String(matchesRes.result?.value || '');
    const matchNum = parseInt(matchText, 10);
    if (!Number.isFinite(matchNum) || matchNum < 8) {
      throw new Error(`Expected >= 8 auto-detected PII boxes, got: "${matchText}"`);
    }

    const workspaceShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(
      join(screenshotDir, 'verify-workspace.png'),
      Buffer.from(workspaceShot.data, 'base64'),
    );

    // 4. Click Burn & Download Clean PDF
    await cdp.send('Runtime.evaluate', {
      expression: `document.querySelector('[data-testid="burn-export-btn"]').click()`,
    });
    await waitForSelector(cdp, '[data-testid="verification-modal"]', 30000);
    await new Promise((r) => setTimeout(r, 400));

    const charsRes = await cdp.send('Runtime.evaluate', {
      expression: `document.querySelector('[data-testid="verify-selectable-chars"]').textContent.trim()`,
      returnByValue: true,
    });
    if (charsRes.result?.value !== '0') {
      throw new Error(`Expected 0 selectable chars post-burn, got: ${charsRes.result?.value}`);
    }

    const modalShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(screenshotDir, 'verify-modal.png'), Buffer.from(modalShot.data, 'base64'));

    // 5. Verify Korean route on mobile viewport (390x844)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await cdp.send('Page.navigate', { url: `${baseUrl}ko/` });
    await waitForSelector(cdp, '[data-testid="load-sample-btn"]');
    await new Promise((r) => setTimeout(r, 400));

    const koHeadline = await cdp.send('Runtime.evaluate', {
      expression: `document.querySelector('h1').textContent`,
      returnByValue: true,
    });
    if (!String(koHeadline.result?.value || '').includes('PDF')) {
      throw new Error('Korean page headline did not render properly');
    }

    const koShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(screenshotDir, 'verify-ko-mobile.png'), Buffer.from(koShot.data, 'base64'));

    // 6. Verify legal & privacy-proof routes load cleanly without placeholders
    for (const legalRel of ['privacy.html', 'terms.html', 'licenses.html', 'privacy-proof/']) {
      const res = await fetch(`${baseUrl}${legalRel}`);
      if (!res.ok) {
        throw new Error(`Expected HTTP 200 for ${baseUrl}${legalRel}, got ${res.status}`);
      }
      const body = await res.text();
      if (body.includes('REPLACE BEFORE LAUNCH') || body.includes('__GITHUB_ISSUES_URL__')) {
        throw new Error(`Unresolved placeholder found in ${legalRel}`);
      }
    }

    // 7. Assert zero external network requests and zero HTTP/runtime failures
    const externalRequests = requestedUrls.filter(
      (u) =>
        !u.startsWith(originUrl) &&
        !u.startsWith('blob:') &&
        !u.startsWith('data:') &&
        u !== 'about:blank',
    );
    if (externalRequests.length > 0) {
      throw new Error(`External requests detected: ${externalRequests.join(', ')}`);
    }
    if (failedResponses.length > 0) {
      throw new Error(`Local HTTP errors detected: ${failedResponses.join(', ')}`);
    }
    if (consoleErrors.length > 0 || exceptions.length > 0) {
      throw new Error(
        `Runtime errors detected! console=${JSON.stringify(consoleErrors)} exceptions=${JSON.stringify(exceptions)}`,
      );
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          basePath,
          billingPaused,
          detectedSamplePiiBoxes: matchNum,
          postBurnSelectableChars: 0,
          totalLocalRequests: requestedUrls.length,
          externalRequests: 0,
          consoleErrors: 0,
          screenshots: [
            'verify-landing.png',
            'verify-workspace.png',
            'verify-modal.png',
            'verify-ko-mobile.png',
          ],
        },
        null,
        2,
      ),
    );
  } finally {
    try {
      cdp?.close();
    } catch {}
    try {
      chromeProc.kill('SIGKILL');
    } catch {}
    await new Promise((r) => server.close(r));
    setTimeout(() => {
      try {
        rmSync(userDataDir, { recursive: true, force: true });
      } catch {}
    }, 300);
  }
}

run().catch((err) => {
  console.error('[verify-browser FAILED]', err);
  process.exit(1);
});
