import type { CustomRule, PiiCategory } from '../types/redaction';

export interface PiiMatch {
  start: number;
  end: number;
  category: PiiCategory;
  maskedPreview: string;
}

const CATEGORY_PRIORITY: Record<PiiCategory, number> = {
  api_key: 110,
  kr_rrn: 100,
  kr_bizno: 95,
  credit_card: 90,
  iban: 85,
  us_ssn: 80,
  email: 75,
  kr_phone: 70,
  intl_phone: 60,
  ipv4: 55,
  custom: 50,
  manual: 10,
};

export function isValidKoreanRrn(rawDigits: string): boolean {
  const digits = rawDigits.replace(/\D/g, '');
  if (!/^\d{13}$/.test(digits)) return false;

  const yy = Number(digits.slice(0, 2));
  const mm = Number(digits.slice(2, 4));
  const dd = Number(digits.slice(4, 6));
  const gender = Number(digits[6]);

  if (gender < 1 || gender > 8) return false;
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return false;

  const century = gender === 1 || gender === 2 || gender === 5 || gender === 6 ? 1900 : 2000;
  const fullYear = century + yy;
  const dateObj = new Date(Date.UTC(fullYear, mm - 1, dd));
  if (
    dateObj.getUTCFullYear() !== fullYear ||
    dateObj.getUTCMonth() !== mm - 1 ||
    dateObj.getUTCDate() !== dd
  ) {
    return false;
  }

  // Post-October 2020 births (2000s gender 3,4,7,8 with YYMM >= 2010) use random trailing digits
  const yymm = Number(digits.slice(0, 4));
  const currentYy = new Date().getUTCFullYear() % 100;
  if ((gender === 3 || gender === 4 || gender === 7 || gender === 8) && yy >= 20 && yy <= currentYy && yymm >= 2010) {
    return true;
  }

  const weights = [2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4, 5];
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(digits[i]) * weights[i];
  }
  const base = gender >= 5 ? 13 : 11;
  const expected = (base - (sum % 11)) % 10;
  return expected === Number(digits[12]);
}

export function isValidKoreanBizNo(rawDigits: string): boolean {
  const digits = rawDigits.replace(/\D/g, '');
  if (!/^\d{10}$/.test(digits)) return false;
  if (/^0+$/.test(digits)) return false;

  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(digits[i]) * weights[i];
  }
  sum += Math.floor((Number(digits[8]) * 5) / 10);
  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === Number(digits[9]);
}

export function isValidLuhn(rawDigits: string): boolean {
  const digits = rawDigits.replace(/\D/g, '');
  if (!/^\d{13,19}$/.test(digits)) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function isValidIban(raw: string): boolean {
  const cleaned = raw.replace(/[\s-]+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(cleaned)) return false;

  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);
  let remainder = 0;
  for (let i = 0; i < rearranged.length; i += 1) {
    const code = rearranged.charCodeAt(i);
    const expanded = code >= 65 && code <= 90 ? String(code - 55) : rearranged[i];
    for (let j = 0; j < expanded.length; j += 1) {
      remainder = (remainder * 10 + Number(expanded[j])) % 97;
    }
  }
  return remainder === 1;
}

export function isValidIpv4(raw: string): boolean {
  const parts = raw.split('.');
  if (parts.length !== 4) return false;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith('0')) return false;
    const num = Number(part);
    if (num < 0 || num > 255) return false;
  }
  return true;
}

export function maskMatchedValue(category: PiiCategory, raw: string): string {
  const trimmed = raw.trim();
  switch (category) {
    case 'kr_rrn':
      return `${trimmed.slice(0, 6)}-*******`;
    case 'kr_bizno':
      return `${trimmed.slice(0, 6)}-*****`;
    case 'credit_card': {
      const digits = trimmed.replace(/\D/g, '');
      return `${digits.slice(0, 4)}-****-****-${digits.slice(-4)}`;
    }
    case 'us_ssn':
      return `***-**-${trimmed.slice(-4)}`;
    case 'email': {
      const atIdx = trimmed.indexOf('@');
      if (atIdx <= 1) return '***@***';
      return `${trimmed[0]}***${trimmed.slice(atIdx)}`;
    }
    case 'api_key':
      return `${trimmed.slice(0, Math.min(7, trimmed.length))}********`;
    case 'iban':
      return `${trimmed.slice(0, 4)} **** **** ${trimmed.slice(-4)}`;
    case 'kr_phone':
    case 'intl_phone':
      return `${trimmed.slice(0, 4)}****${trimmed.slice(-4)}`;
    case 'ipv4': {
      const parts = trimmed.split('.');
      return `${parts[0]}.${parts[1]}.*.*`;
    }
    default:
      if (trimmed.length <= 2) return '***';
      return `${trimmed[0]}***${trimmed[trimmed.length - 1]}`;
  }
}

function collectRegexMatches(
  text: string,
  regex: RegExp,
  category: PiiCategory,
  candidates: PiiMatch[],
  validator?: (raw: string) => boolean,
): void {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const re = new RegExp(regex.source, flags);
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const raw = match[0];
    if (!raw) {
      re.lastIndex += 1;
      continue;
    }
    if (!validator || validator(raw)) {
      candidates.push({
        start: match.index,
        end: match.index + raw.length,
        category,
        maskedPreview: maskMatchedValue(category, raw),
      });
    }
  }
}

export function detectPiiInText(
  text: string,
  enabledCategories: Set<PiiCategory>,
  customRules: CustomRule[] = [],
): PiiMatch[] {
  if (!text) return [];
  const candidates: PiiMatch[] = [];

  if (enabledCategories.has('api_key')) {
    collectRegexMatches(
      text,
      /(?:sk-proj-[A-Za-z0-9_-]{20,}|sk-(?:live|test|ant|svcacct)?[A-Za-z0-9_-]{20,}|rk_(?:live|test)_[A-Za-z0-9]{16,}|(?:AKIA|ASIA)[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9_]{30,}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35}|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})/,
      'api_key',
      candidates,
    );
  }

  if (enabledCategories.has('kr_rrn')) {
    collectRegexMatches(text, /(?<!\d)\d{6}-?[1-8]\d{6}(?!\d)/, 'kr_rrn', candidates, isValidKoreanRrn);
  }

  if (enabledCategories.has('kr_bizno')) {
    collectRegexMatches(text, /(?<!\d)\d{3}-\d{2}-\d{5}(?!\d)/, 'kr_bizno', candidates, isValidKoreanBizNo);
  }

  if (enabledCategories.has('credit_card')) {
    collectRegexMatches(
      text,
      /(?<!\d)(?:\d{4}[ -]?){3}\d{1,7}(?!\d)|(?<!\d)\d{13,19}(?!\d)/,
      'credit_card',
      candidates,
      (raw) => {
        if (/^\d{6}-\d{7}$/.test(raw.trim())) return false;
        return isValidLuhn(raw);
      },
    );
  }

  if (enabledCategories.has('iban')) {
    collectRegexMatches(
      text,
      /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]){11,30}\b/,
      'iban',
      candidates,
      isValidIban,
    );
  }

  if (enabledCategories.has('us_ssn')) {
    collectRegexMatches(
      text,
      /(?<!\d)(?!000|666|9\d{2})\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?!\d)/,
      'us_ssn',
      candidates,
    );
  }

  if (enabledCategories.has('email')) {
    collectRegexMatches(
      text,
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
      'email',
      candidates,
    );
  }

  if (enabledCategories.has('kr_phone')) {
    collectRegexMatches(
      text,
      /(?<!\d)(?:01[016789]-\d{3,4}-\d{4}|02-\d{3,4}-\d{4}|0[3-6][1-5]-\d{3,4}-\d{4}|070-\d{3,4}-\d{4}|010\d{8})(?!\d)/,
      'kr_phone',
      candidates,
    );
  }

  if (enabledCategories.has('intl_phone')) {
    collectRegexMatches(
      text,
      /(?<!\d)\+\d{1,3}[ -]?(?:\(\d{1,4}\)[ -]?)?\d{2,4}[ -]?\d{3,4}[ -]?\d{3,4}(?!\d)/,
      'intl_phone',
      candidates,
    );
  }

  if (enabledCategories.has('ipv4')) {
    collectRegexMatches(
      text,
      /(?<![\d.vV])(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?![\d.])/,
      'ipv4',
      candidates,
      isValidIpv4,
    );
  }

  if (enabledCategories.has('custom')) {
    for (const rule of customRules) {
      if (!rule.enabled || !rule.pattern.trim()) continue;
      try {
        const flags = rule.caseSensitive ? 'g' : 'gi';
        const source = rule.isRegex
          ? rule.pattern
          : rule.pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        collectRegexMatches(text, new RegExp(source, flags), 'custom', candidates);
      } catch {
        // Ignore malformed user regex gracefully
      }
    }
  }

  // Resolve overlapping spans: higher priority first, then longer span, then earlier start
  candidates.sort((a, b) => {
    const prioDiff = CATEGORY_PRIORITY[b.category] - CATEGORY_PRIORITY[a.category];
    if (prioDiff !== 0) return prioDiff;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: PiiMatch[] = [];
  for (const cand of candidates) {
    const overlaps = accepted.some((existing) => cand.start < existing.end && cand.end > existing.start);
    if (!overlaps) {
      accepted.push(cand);
    }
  }

  accepted.sort((a, b) => a.start - b.start);
  return accepted;
}
