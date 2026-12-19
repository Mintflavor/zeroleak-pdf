import {
  MONETIZATION_CONFIG,
  type CheckoutProvider,
  type MonetizationConfig,
} from '../config/monetization';
import type { LicenseState } from '../types/redaction';

const LICENSE_STORAGE_KEY = 'zeroleak_license_v1';

export const FREE_LICENSE_STATE: LicenseState = {
  active: false,
  plan: 'free',
  provider: 'none',
  licenseKeyMasked: '',
  licenseKey: '',
};

export function maskLicenseKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '****';
  return `${trimmed.slice(0, 4)}-${'*'.repeat(8)}-${trimmed.slice(-4)}`;
}

export function getPolarApiBase(useSandbox = MONETIZATION_CONFIG.polarUseSandbox): string {
  return useSandbox ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh';
}

export function loadStoredLicense(): LicenseState {
  if (typeof window === 'undefined') return FREE_LICENSE_STATE;
  try {
    const raw = window.localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return FREE_LICENSE_STATE;
    const parsed = JSON.parse(raw) as LicenseState;
    if (!parsed || !parsed.active || !parsed.licenseKey) return FREE_LICENSE_STATE;
    return parsed;
  } catch {
    return FREE_LICENSE_STATE;
  }
}

export function saveStoredLicense(state: LicenseState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function deactivateLicense(): LicenseState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LICENSE_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return FREE_LICENSE_STATE;
}

export async function deactivatePolarActivation(
  state: LicenseState,
  config: MonetizationConfig = MONETIZATION_CONFIG,
): Promise<void> {
  const orgId = config.polarOrganizationId.trim();
  if (state.provider !== 'polar' || !state.instanceId || !state.licenseKey || !orgId) {
    return;
  }
  const base = getPolarApiBase(config.polarUseSandbox);
  try {
    await fetch(`${base}/v1/customer-portal/license-keys/deactivate`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        key: state.licenseKey,
        organization_id: orgId,
        activation_id: state.instanceId,
      }),
    });
  } catch {
    // Best-effort remote deactivation; local storage still clears
  }
}

export function parsePolarResponse(
  payload: Record<string, unknown>,
  licenseKey: string,
  config: MonetizationConfig = MONETIZATION_CONFIG,
): { ok: boolean; state?: LicenseState; error?: string } {
  const nestedLicense =
    payload.license_key && typeof payload.license_key === 'object'
      ? (payload.license_key as Record<string, unknown>)
      : null;
  const licenseObj = nestedLicense ?? payload;
  const activationObj =
    payload.activation && typeof payload.activation === 'object'
      ? (payload.activation as Record<string, unknown>)
      : null;

  const status = String(licenseObj.status ?? '').toLowerCase();
  if (!status) {
    const errMsg = payload.detail || payload.error || 'License key status missing';
    return { ok: false, error: String(errMsg) };
  }
  if (status === 'revoked' || status === 'disabled') {
    return { ok: false, error: `License status is ${status}` };
  }

  const expiresAt = licenseObj.expires_at ? String(licenseObj.expires_at) : null;
  if (expiresAt) {
    const parsedTime = Date.parse(expiresAt);
    if (Number.isFinite(parsedTime) && parsedTime <= Date.now()) {
      return { ok: false, error: 'License key has expired' };
    }
  }

  const configuredOrg = config.polarOrganizationId.trim();
  if (
    configuredOrg &&
    licenseObj.organization_id &&
    String(licenseObj.organization_id) !== configuredOrg
  ) {
    return { ok: false, error: 'License does not belong to this organization' };
  }

  const benefitId = licenseObj.benefit_id ? String(licenseObj.benefit_id) : '';
  const configuredLifetime = config.polarBenefitIdLifetime.trim();
  const configuredMonthly = config.polarBenefitIdMonthly.trim();
  if (configuredLifetime || configuredMonthly) {
    const matchesLifetime = Boolean(configuredLifetime && benefitId === configuredLifetime);
    const matchesMonthly = Boolean(configuredMonthly && benefitId === configuredMonthly);
    if (!matchesLifetime && !matchesMonthly) {
      return { ok: false, error: 'License benefit does not match ZeroLeak PDF Pro' };
    }
  }

  const plan =
    configuredMonthly && benefitId === configuredMonthly ? 'pro_monthly' : 'pro_lifetime';

  const activationId = nestedLicense
    ? payload.id
      ? String(payload.id)
      : undefined
    : activationObj?.id
      ? String(activationObj.id)
      : undefined;

  return {
    ok: true,
    state: {
      active: true,
      plan,
      provider: 'polar',
      licenseKey,
      licenseKeyMasked: maskLicenseKey(licenseKey),
      instanceId: activationId,
      activatedAtIso: new Date().toISOString(),
      lastValidatedIso: new Date().toISOString(),
    },
  };
}

export function parseLemonSqueezyResponse(
  payload: Record<string, unknown>,
  licenseKey: string,
  expectedStoreId = MONETIZATION_CONFIG.lemonSqueezyStoreId,
): { ok: boolean; state?: LicenseState; error?: string } {
  const activated = Boolean(payload.activated ?? payload.valid);
  const meta = (payload.meta ?? {}) as Record<string, unknown>;
  const licenseObj = (payload.license_key ?? {}) as Record<string, unknown>;
  const instance = (payload.instance ?? {}) as Record<string, unknown>;

  if (!activated) {
    return {
      ok: false,
      error: String(payload.error || 'License is inactive or invalid'),
    };
  }

  if (expectedStoreId && meta.store_id && String(meta.store_id) !== String(expectedStoreId)) {
    return { ok: false, error: 'License does not belong to this store' };
  }

  const status = String(licenseObj.status ?? 'active');
  if (status === 'disabled' || status === 'expired') {
    return { ok: false, error: `License status is ${status}` };
  }

  const variantName = String(meta.variant_name ?? '').toLowerCase();
  const plan = variantName.includes('month') ? 'pro_monthly' : 'pro_lifetime';

  return {
    ok: true,
    state: {
      active: true,
      plan,
      provider: 'lemonsqueezy',
      licenseKey,
      licenseKeyMasked: maskLicenseKey(licenseKey),
      instanceId: instance.id ? String(instance.id) : undefined,
      customerEmail: meta.customer_email ? String(meta.customer_email) : undefined,
      activatedAtIso: new Date().toISOString(),
      lastValidatedIso: new Date().toISOString(),
    },
  };
}

export function parseGumroadResponse(
  payload: Record<string, unknown>,
  licenseKey: string,
): { ok: boolean; state?: LicenseState; error?: string } {
  if (!payload.success) {
    return { ok: false, error: String(payload.message || 'Gumroad license verification failed') };
  }
  const purchase = (payload.purchase ?? {}) as Record<string, unknown>;
  if (purchase.refunded || purchase.chargebacked) {
    return { ok: false, error: 'License has been refunded or disputed' };
  }
  const recurrence = String(purchase.recurrence ?? '').toLowerCase();
  const plan = recurrence.includes('month') ? 'pro_monthly' : 'pro_lifetime';

  return {
    ok: true,
    state: {
      active: true,
      plan,
      provider: 'gumroad',
      licenseKey,
      licenseKeyMasked: maskLicenseKey(licenseKey),
      customerEmail: purchase.email ? String(purchase.email) : undefined,
      activatedAtIso: new Date().toISOString(),
      lastValidatedIso: new Date().toISOString(),
    },
  };
}

async function activatePolarLicense(
  key: string,
  config: MonetizationConfig = MONETIZATION_CONFIG,
): Promise<{ ok: boolean; state?: LicenseState; error?: string }> {
  const orgId = config.polarOrganizationId.trim();
  if (!orgId) {
    return { ok: false, error: 'Polar organization ID is not configured' };
  }

  const base = getPolarApiBase(config.polarUseSandbox);
  const activateRes = await fetch(`${base}/v1/customer-portal/license-keys/activate`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key,
      organization_id: orgId,
      label: 'ZeroLeak-PDF-Browser',
    }),
  });
  const activateData = (await activateRes.json().catch(() => ({}))) as Record<string, unknown>;

  if (activateRes.ok) {
    const nested =
      activateData.license_key && typeof activateData.license_key === 'object'
        ? (activateData.license_key as Record<string, unknown>)
        : null;
    if (nested && nested.status) {
      const parsed = parsePolarResponse(activateData, key, config);
      if (parsed.ok && parsed.state) saveStoredLicense(parsed.state);
      return parsed;
    }

    const activationId = activateData.id ? String(activateData.id) : undefined;
    const validateRes = await fetch(`${base}/v1/customer-portal/license-keys/validate`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        key,
        organization_id: orgId,
        ...(activationId ? { activation_id: activationId } : {}),
      }),
    });
    const validateData = (await validateRes.json().catch(() => ({}))) as Record<string, unknown>;
    if (!validateRes.ok) {
      return {
        ok: false,
        error: String(validateData.detail || validateData.error || 'Polar license validation failed'),
      };
    }
    const mergedPayload =
      activationId && !validateData.activation
        ? { ...validateData, activation: { id: activationId } }
        : validateData;
    const parsed = parsePolarResponse(mergedPayload, key, config);
    if (parsed.ok && parsed.state) saveStoredLicense(parsed.state);
    return parsed;
  }

  // Fallback for benefits without activation limits enabled
  const fallbackRes = await fetch(`${base}/v1/customer-portal/license-keys/validate`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key,
      organization_id: orgId,
    }),
  });
  const fallbackData = (await fallbackRes.json().catch(() => ({}))) as Record<string, unknown>;
  if (!fallbackRes.ok) {
    return {
      ok: false,
      error: String(
        fallbackData.detail ||
          fallbackData.error ||
          activateData.detail ||
          activateData.error ||
          'Polar license verification failed',
      ),
    };
  }
  const parsed = parsePolarResponse(fallbackData, key, config);
  if (parsed.ok && parsed.state) saveStoredLicense(parsed.state);
  return parsed;
}

export async function activateLicenseKey(
  rawKey: string,
  providerOverride?: CheckoutProvider,
): Promise<{ ok: boolean; state?: LicenseState; error?: string }> {
  const key = rawKey.trim();
  if (!key) {
    return { ok: false, error: 'License key is required' };
  }

  const provider = providerOverride ?? MONETIZATION_CONFIG.provider;

  if (provider === 'polar') {
    return activatePolarLicense(key);
  }

  if (provider === 'lemonsqueezy') {
    const res = await fetch('https://api.lemonsqueezy.com/v1/licenses/activate', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        license_key: key,
        instance_name: 'ZeroLeak-PDF-Browser',
      }),
    });
    const data = (await res.json()) as Record<string, unknown>;
    const parsed = parseLemonSqueezyResponse(data, key);
    if (parsed.ok && parsed.state) {
      saveStoredLicense(parsed.state);
    }
    return parsed;
  }

  if (!MONETIZATION_CONFIG.gumroadProductId) {
    return { ok: false, error: 'Gumroad product ID is not configured' };
  }

  const res = await fetch('https://api.gumroad.com/v2/licenses/verify', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      product_id: MONETIZATION_CONFIG.gumroadProductId,
      license_key: key,
      increment_uses_count: 'true',
    }),
  });
  const data = (await res.json()) as Record<string, unknown>;
  const parsed = parseGumroadResponse(data, key);
  if (parsed.ok && parsed.state) {
    saveStoredLicense(parsed.state);
  }
  return parsed;
}
