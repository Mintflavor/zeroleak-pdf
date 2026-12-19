export type CheckoutProvider = 'polar' | 'lemonsqueezy' | 'gumroad';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export interface MonetizationConfig {
  provider: CheckoutProvider;
  /** When true, paid checkout & key activation show a Public Beta Coming Soon state while keeping Free limits intact */
  billingPaused: boolean;
  /** Deployed origin + base path without trailing slash (e.g., https://<owner>.github.io/zeroleak-pdf) */
  siteUrl: string;
  /** Public GitHub repository URL for source transparency & feedback */
  githubRepoUrl: string;
  /** Public GitHub Issues URL used as beta support/contact channel */
  githubIssuesUrl: string;
  /** Optional GA4 Measurement ID injected solely on the static marketing landing page (/) */
  ga4MeasurementId: string;
  /** Polar, Lemon Squeezy, or Gumroad checkout link for the $19 Lifetime plan */
  checkoutUrlLifetime: string;
  /** Polar, Lemon Squeezy, or Gumroad checkout link for the $9/mo plan */
  checkoutUrlMonthly: string;
  /** Polar.sh organization UUID (Settings -> Identifiers -> Organization ID) */
  polarOrganizationId: string;
  /** Optional Polar.sh benefit ID for the Lifetime license key */
  polarBenefitIdLifetime: string;
  /** Optional Polar.sh benefit ID for the Monthly license key */
  polarBenefitIdMonthly: string;
  /** Set true only when testing against sandbox-api.polar.sh */
  polarUseSandbox: boolean;
  /** Optional Lemon Squeezy store ID for strict license validation */
  lemonSqueezyStoreId: string;
  /** Optional Gumroad product ID/permalink when provider === 'gumroad' */
  gumroadProductId: string;
  prices: {
    lifetimeUsd: number;
    monthlyUsd: number;
    lifetimeKrw: string;
    monthlyKrw: string;
  };
  freeLimits: {
    maxPages: number;
    maxDpi: number;
    maxCustomTerms: number;
    allowBatch: boolean;
    allowAuditCert: boolean;
  };
  proLimits: {
    maxPages: number;
    maxDpi: number;
    maxCustomTerms: number;
    allowBatch: boolean;
    allowAuditCert: boolean;
  };
  /** Optional Google AdSense Publisher ID (e.g., 'ca-pub-xxxxxxxxxxxxxxxx'). Leave blank to keep ads hidden. */
  adsenseClientId: string;
  /** Optional AdSense footer slot ID */
  adsenseSlotFooter: string;
}

export const MONETIZATION_CONFIG: MonetizationConfig = {
  provider: 'polar',
  billingPaused: true,
  siteUrl: (env.VITE_SITE_URL || 'https://mintflavor.github.io/zeroleak-pdf').replace(/\/$/, ''),
  githubRepoUrl: env.VITE_GITHUB_REPO_URL || 'https://github.com/Mintflavor/zeroleak-pdf',
  githubIssuesUrl:
    env.VITE_GITHUB_ISSUES_URL || 'https://github.com/Mintflavor/zeroleak-pdf/issues',
  ga4MeasurementId: env.VITE_GA4_MEASUREMENT_ID || 'G-ZBGSQK92H8',
  checkoutUrlLifetime: 'https://buy.polar.sh/polar_cl_QxcMXwa2l3suy0DMniWpO77mOSfYb6v7Aq5v03BzGzw',
  checkoutUrlMonthly: 'https://buy.polar.sh/polar_cl_6AXZXc3RbljhEL3varvqT6WSlNU0OorIs52ys3EpoHg',
  polarOrganizationId: '7eb38290-5c89-4bb8-876c-2facab2b42d6',
  polarBenefitIdLifetime: 'c4fe2bb2-da60-4b24-9ce9-af0033270ee2',
  polarBenefitIdMonthly: 'ba26ecfc-0474-4ec8-af1e-2f3e0dae8bcc',
  polarUseSandbox: false,
  lemonSqueezyStoreId: '',
  gumroadProductId: '',
  prices: {
    lifetimeUsd: 19,
    monthlyUsd: 9,
    lifetimeKrw: '약 ₩26,000',
    monthlyKrw: '약 ₩12,000',
  },
  freeLimits: {
    maxPages: 3,
    maxDpi: 150,
    maxCustomTerms: 1,
    allowBatch: false,
    allowAuditCert: false,
  },
  proLimits: {
    maxPages: Infinity,
    maxDpi: 300,
    maxCustomTerms: Infinity,
    allowBatch: true,
    allowAuditCert: true,
  },
  adsenseClientId: '',
  adsenseSlotFooter: '',
};

function isValidHttpsUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isCheckoutConfigured(config: MonetizationConfig = MONETIZATION_CONFIG): boolean {
  return (
    isValidHttpsUrl(config.checkoutUrlLifetime) ||
    isValidHttpsUrl(config.checkoutUrlMonthly)
  );
}

export function isBillingAvailable(config: MonetizationConfig = MONETIZATION_CONFIG): boolean {
  return !config.billingPaused && isCheckoutConfigured(config);
}

export function getCheckoutUrl(
  plan: 'lifetime' | 'monthly',
  config: MonetizationConfig = MONETIZATION_CONFIG,
): string | null {
  const raw = plan === 'lifetime' ? config.checkoutUrlLifetime : config.checkoutUrlMonthly;
  return isValidHttpsUrl(raw) ? raw.trim() : null;
}

export function getActiveCheckoutUrl(
  plan: 'lifetime' | 'monthly',
  config: MonetizationConfig = MONETIZATION_CONFIG,
): string | null {
  if (config.billingPaused) return null;
  return getCheckoutUrl(plan, config);
}
