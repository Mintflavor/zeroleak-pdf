export type CheckoutProvider = 'polar' | 'lemonsqueezy' | 'gumroad';

export interface MonetizationConfig {
  provider: CheckoutProvider;
  /** Replace with your custom domain (e.g., https://zeroleakpdf.com) once connected */
  siteUrl: string;
  /** Paste your Polar, Lemon Squeezy, or Gumroad checkout link for the $19 Lifetime plan */
  checkoutUrlLifetime: string;
  /** Paste your Polar, Lemon Squeezy, or Gumroad checkout link for the $9/mo plan */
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
  siteUrl: 'https://zeroleakpdf.pages.dev',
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

export function getCheckoutUrl(
  plan: 'lifetime' | 'monthly',
  config: MonetizationConfig = MONETIZATION_CONFIG,
): string | null {
  const raw = plan === 'lifetime' ? config.checkoutUrlLifetime : config.checkoutUrlMonthly;
  return isValidHttpsUrl(raw) ? raw.trim() : null;
}
