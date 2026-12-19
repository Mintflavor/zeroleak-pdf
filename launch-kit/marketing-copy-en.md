# English Launch & Distribution Copy Kit

## 1. Show HN (Hacker News)
**Title:** Show HN: ZeroLeak PDF – Browser-local PDF redactor with pixel-burn & CSP lock

**Body:**
Hi HN,

Most "free PDF redactors" either upload your confidential contract to a remote server, or simply draw a black rectangle over the text layer so anyone can still Cmd+C the SSN underneath.

I built **ZeroLeak PDF**, a zero-backend-storage, client-side PDF redactor & metadata sanitizer that processes documents in browser RAM:
- **Zero PDF Uploads (CSP Enforced):** `connect-src 'self' https://api.polar.sh` (solely for optional Polar license key verification). Open DevTools Network tab on `/studio/` and watch 0 bytes of document data leave your browser.
- **True Pixel-Burn:** Renders pages to Canvas via `pdfjs-dist`, paints opaque masks straight into the RGBA buffer, rebuilds a fresh PDF via `pdf-lib` with wiped Info/XMP metadata, and immediately re-parses the output to prove `0 selectable text chars`.
- **Checksum-Verified PII Engine:** Detects Credit Cards (Luhn), IBAN (ISO 13616 mod-97), US SSN, API keys (`sk-proj-`, `AKIA`, `ghp_`, JWT), plus Korean RRN/Business Reg numbers.

There's a built-in 4-page synthetic confidential sample PDF button so you can test the whole detect → pixel-burn → forensic audit flow in 10 seconds without uploading your own file.

Live link: https://zeroleakpdf.pages.dev

---

## 2. Product Hunt
**Tagline:** Permanently redact PDFs & wipe metadata without uploading a byte

**Description:**
ZeroLeak PDF lets lawyers, founders, HR teams, and engineers permanently redact sensitive PDFs right inside the browser. Unlike overlay masking tools that leave copyable text underneath, ZeroLeak PDF raster-burns masks directly into pixels, strips hidden Author/Creator/XMP metadata, and verifies `0 selectable text chars` on every export.

---

## 3. Reddit (`r/privacy`, `r/selfhosted`, `r/SideProject`)
**Title:** I built a strict-CSP, zero-upload PDF redactor that actually destroys underlying text (pixel-burn + metadata wipe)

**Post:**
Whenever people redact bank statements, tax docs, or contracts with standard PDF viewers, they often just slap a black box over text — which leaves the text layer completely copyable underneath. And cloud redactors ask you to upload your unredacted file first.

So I built **ZeroLeak PDF**:
1. Runs client-side in browser RAM (`pdfjs-dist` + `pdf-lib` + Canvas, installable as an offline PWA).
2. Auto-detects SSNs, Luhn-checked credit cards, IBANs, emails, API keys, and custom regex terms.
3. Shows every hidden metadata field (`Author`, `Creator`, `XMP`, `Annotations`) before wiping them.
4. Flattens & burns boxes directly into pixels, then runs a local self-audit proving 0 selectable characters remain.

Free for single PDFs up to 3 pages (no signup). Includes a 1-click synthetic sample PDF to test in DevTools Network tab. Feedback welcome!
