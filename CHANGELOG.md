# Changelog

All notable changes to **ZeroLeak PDF** will be documented in this file.

## [1.0.0] - 2026-12-19

### Added
- **Core Zero-Upload PDF Redactor (`/studio/`, `/ko/`, `/metadata-stripper/`)**:
  - 100% browser-local PDF rendering, text mapping, raster pixel-burn flattening, and local re-verification (`0` selectable text post-burn).
  - Korean & Global PII checksum detectors (Korean RRN, Business Reg No, Korean Phone, US SSN, Luhn Credit Cards, IBAN, IPv4, API Keys, Email, Custom Regex, Manual Drag Boxes).
  - Metadata & XMP scrubbing, 1-click 4-page synthetic demo PDF, batch ZIP export (Pro), and local verification report PDF/JSON export (Pro).
- **Monetization (Polar.sh MoR)**:
  - Live Polar checkout links (`$19` Pro Lifetime, `$9/mo` Pro Monthly) and zero-backend client license key `activate`/`validate`/`deactivate` flow.
- **Marketing & Legal Pages**:
  - Static landing page (`/`) passing `design-taste-frontend` Finish Gate (`0 FAIL`).
  - Route-split `privacy.html`, `terms.html` (EN + KR summaries), `licenses.html`, and `privacy-proof/index.html`.
  - Strict CSP headers (`public/_headers`, `vercel.json`) restricting `connect-src` to `'self' https://api.polar.sh`.
- **Projectization & Tooling**:
  - Added `README.md`, `AGENTS.md`, `ROADMAP.md`, `CHANGELOG.md`, `.gitignore`, `.editorconfig`, `.env.example`, `wrangler.toml`, and GitHub Actions CI (`.github/workflows/ci.yml`).
  - Added automated launch readiness checker (`scripts/check-launch-ready.mjs`) and release ZIP packager (`scripts/package-release.mjs`).
  - Removed conversation-specific hardcoded paths from `scripts/verify-browser.mjs`.
