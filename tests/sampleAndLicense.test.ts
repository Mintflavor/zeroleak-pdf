import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import {
  getActiveCheckoutUrl,
  getCheckoutUrl,
  isBillingAvailable,
  isCheckoutConfigured,
  MONETIZATION_CONFIG,
} from '../src/config/monetization';
import {
  getPolarApiBase,
  parseGumroadResponse,
  parseLemonSqueezyResponse,
  parsePolarResponse,
} from '../src/lib/license';
import { buildAuditCertificatePdf, buildBatchZip } from '../src/lib/pdfRedactor';
import { generateConfidentialSamplePdf } from '../src/lib/samplePdf';

describe('Sample PDF & Forensic Artifacts', () => {
  it('generates a 4-page synthetic confidential PDF with embedded dirty metadata', async () => {
    const bytes = await generateConfidentialSamplePdf();
    expect(bytes.byteLength).toBeGreaterThan(1500);

    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBe(4);
    expect(parsed.getTitle()).toBe('CONFIDENTIAL_Salary_And_API_Credentials_2026');
    expect(parsed.getAuthor()).toBe('Kim Minsoo (HR Dept)');
    expect(parsed.getCreator()).toBe('Internal ERP v4.2');
  });

  it('builds a valid PDF Compliance Audit Certificate and Batch ZIP', async () => {
    const certBytes = await buildAuditCertificatePdf(
      {
        selectableTextChars: 0,
        remainingAnnotations: 0,
        metadataScrubbed: true,
        pagesProcessed: 4,
        totalSourcePages: 4,
        redactionsApplied: 12,
        outputBytesLength: 102400,
        verifiedAtIso: '2026-12-17T00:00:00.000Z',
        sha256Hex: 'a'.repeat(64),
      },
      {
        title: 'Confidential',
        author: 'Jane Doe',
        subject: '',
        keywords: '',
        creator: 'Word',
        producer: 'Acrobat',
        creationDate: '',
        modDate: '',
        hasXmpMetadata: true,
        annotationCount: 2,
        pageCount: 4,
        fileSizeBytes: 50000,
      },
      'contract.pdf',
    );
    expect(new TextDecoder().decode(certBytes.slice(0, 5))).toBe('%PDF-');

    const zipBytes = await buildBatchZip([
      { name: 'a.pdf', bytes: certBytes, reportJson: '{"selectableTextChars":0}' },
    ]);
    // ZIP magic bytes PK\x03\x04
    expect(zipBytes[0]).toBe(0x50);
    expect(zipBytes[1]).toBe(0x4b);
  });
});

describe('Monetization Config & License Parsing', () => {
  it('treats blank checkout placeholders as unconfigured and validates live Polar config', () => {
    const blankConfig = {
      ...MONETIZATION_CONFIG,
      checkoutUrlLifetime: '',
      checkoutUrlMonthly: '',
    };
    expect(isCheckoutConfigured(blankConfig)).toBe(false);
    expect(getCheckoutUrl('lifetime', blankConfig)).toBeNull();

    expect(isCheckoutConfigured(MONETIZATION_CONFIG)).toBe(true);
    expect(MONETIZATION_CONFIG.provider).toBe('polar');
    expect(MONETIZATION_CONFIG.polarOrganizationId).toBe('7eb38290-5c89-4bb8-876c-2facab2b42d6');
    expect(getCheckoutUrl('lifetime', MONETIZATION_CONFIG)).toMatch(/^https:\/\/buy\.polar\.sh\//);
    expect(getCheckoutUrl('monthly', MONETIZATION_CONFIG)).toMatch(/^https:\/\/buy\.polar\.sh\//);

    // Public Beta mode pauses billing while preserving configured Polar links
    expect(MONETIZATION_CONFIG.billingPaused).toBe(true);
    expect(isBillingAvailable(MONETIZATION_CONFIG)).toBe(false);
    expect(getActiveCheckoutUrl('lifetime', MONETIZATION_CONFIG)).toBeNull();
    expect(getActiveCheckoutUrl('monthly', MONETIZATION_CONFIG)).toBeNull();

    const activeConfig = { ...MONETIZATION_CONFIG, billingPaused: false };
    expect(isBillingAvailable(activeConfig)).toBe(true);
    expect(getActiveCheckoutUrl('lifetime', activeConfig)).toMatch(/^https:\/\/buy\.polar\.sh\//);
    expect(getActiveCheckoutUrl('monthly', activeConfig)).toMatch(/^https:\/\/buy\.polar\.sh\//);
  });

  it('parses Lemon Squeezy activation responses accurately', () => {
    const ok = parseLemonSqueezyResponse(
      {
        activated: true,
        license_key: { status: 'active' },
        instance: { id: 'inst-1' },
        meta: { store_id: 999, variant_name: 'Pro Lifetime', customer_email: 'buyer@test.com' },
      },
      'ABCD-EFGH-1234-5678',
      '999',
    );
    expect(ok.ok).toBe(true);
    expect(ok.state?.plan).toBe('pro_lifetime');
    expect(ok.state?.licenseKeyMasked).toBe('ABCD-********-5678');

    const wrongStore = parseLemonSqueezyResponse(
      { activated: true, meta: { store_id: 111 } },
      'ABCD-EFGH-1234-5678',
      '999',
    );
    expect(wrongStore.ok).toBe(false);
  });

  it('parses Gumroad license verify responses accurately', () => {
    const monthly = parseGumroadResponse(
      { success: true, purchase: { recurrence: 'monthly', email: 'u@test.com' } },
      'GUM-KEY-9999-1111',
    );
    expect(monthly.ok).toBe(true);
    expect(monthly.state?.plan).toBe('pro_monthly');

    const refunded = parseGumroadResponse(
      { success: true, purchase: { refunded: true } },
      'GUM-KEY-9999-1111',
    );
    expect(refunded.ok).toBe(false);
  });

  it('selects Polar API base URL for production vs sandbox', () => {
    expect(getPolarApiBase(false)).toBe('https://api.polar.sh');
    expect(getPolarApiBase(true)).toBe('https://sandbox-api.polar.sh');
  });

  it('parses Polar activation and direct validate responses with benefit/org checks', () => {
    const polarConfig = {
      ...MONETIZATION_CONFIG,
      provider: 'polar' as const,
      polarOrganizationId: 'org-uuid-1',
      polarBenefitIdLifetime: 'ben-life-1',
      polarBenefitIdMonthly: 'ben-month-1',
    };

    const activated = parsePolarResponse(
      {
        id: 'act-uuid-1',
        license_key: {
          status: 'granted',
          organization_id: 'org-uuid-1',
          benefit_id: 'ben-life-1',
          expires_at: null,
        },
      },
      'ZLPDF-1111-2222-3333',
      polarConfig,
    );
    expect(activated.ok).toBe(true);
    expect(activated.state?.provider).toBe('polar');
    expect(activated.state?.plan).toBe('pro_lifetime');
    expect(activated.state?.instanceId).toBe('act-uuid-1');

    const validatedMonthly = parsePolarResponse(
      {
        id: 'key-uuid-2',
        status: 'granted',
        organization_id: 'org-uuid-1',
        benefit_id: 'ben-month-1',
        expires_at: '2099-01-01T00:00:00Z',
        activation: { id: 'act-uuid-2' },
      },
      'ZLPDF-AAAA-BBBB-CCCC',
      polarConfig,
    );
    expect(validatedMonthly.ok).toBe(true);
    expect(validatedMonthly.state?.plan).toBe('pro_monthly');
    expect(validatedMonthly.state?.instanceId).toBe('act-uuid-2');

    const revoked = parsePolarResponse(
      { status: 'revoked', organization_id: 'org-uuid-1', benefit_id: 'ben-life-1' },
      'ZLPDF-REVOKED-KEY',
      polarConfig,
    );
    expect(revoked.ok).toBe(false);

    const expired = parsePolarResponse(
      {
        status: 'granted',
        organization_id: 'org-uuid-1',
        benefit_id: 'ben-life-1',
        expires_at: '2020-01-01T00:00:00Z',
      },
      'ZLPDF-EXPIRED-KEY',
      polarConfig,
    );
    expect(expired.ok).toBe(false);

    const wrongBenefit = parsePolarResponse(
      { status: 'granted', organization_id: 'org-uuid-1', benefit_id: 'other-benefit' },
      'ZLPDF-OTHER-KEY',
      polarConfig,
    );
    expect(wrongBenefit.ok).toBe(false);
  });
});
