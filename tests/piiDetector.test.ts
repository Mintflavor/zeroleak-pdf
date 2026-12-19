import { describe, expect, it } from 'vitest';
import {
  detectPiiInText,
  isValidIban,
  isValidIpv4,
  isValidKoreanBizNo,
  isValidKoreanRrn,
  isValidLuhn,
} from '../src/lib/piiDetector';
import type { PiiCategory } from '../src/types/redaction';

function makeValidRrn(prefix6: string, gender: number, mid5 = '23456'): string {
  const base12 = `${prefix6}${gender}${mid5}`;
  const weights = [2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4, 5];
  let sum = 0;
  for (let i = 0; i < 12; i += 1) sum += Number(base12[i]) * weights[i];
  const base = gender >= 5 ? 13 : 11;
  const check = (base - (sum % 11)) % 10;
  return `${prefix6}-${gender}${mid5}${check}`;
}

function makeValidBizNo(prefix9: string): string {
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += Number(prefix9[i]) * weights[i];
  sum += Math.floor((Number(prefix9[8]) * 5) / 10);
  const check = (10 - (sum % 10)) % 10;
  return `${prefix9.slice(0, 3)}-${prefix9.slice(3, 5)}-${prefix9.slice(5, 9)}${check}`;
}

describe('PII Checksum Validators', () => {
  it('validates Korean RRN checksums for citizens and foreigners', () => {
    const citizen = makeValidRrn('900101', 1);
    const foreigner = makeValidRrn('880715', 5);
    expect(isValidKoreanRrn(citizen)).toBe(true);
    expect(isValidKoreanRrn(foreigner)).toBe(true);
    // Invalid last digit
    const wrongCheck = `${citizen.slice(0, -1)}${(Number(citizen.slice(-1)) + 1) % 10}`;
    expect(isValidKoreanRrn(wrongCheck)).toBe(false);
    // Invalid calendar date (Feb 30)
    expect(isValidKoreanRrn('900230-1234567')).toBe(false);
    // Invalid gender code 9
    expect(isValidKoreanRrn('900101-9234567')).toBe(false);
    // Post-Oct-2020 random trailing digits allowed for 2000s cohorts >= 2010
    expect(isValidKoreanRrn('220514-3999999')).toBe(true);
  });

  it('validates Korean Business Registration Numbers (NTS weight checksum)', () => {
    const valid = makeValidBizNo('220816251');
    expect(isValidKoreanBizNo(valid)).toBe(true);
    const wrong = `${valid.slice(0, -1)}${(Number(valid.slice(-1)) + 1) % 10}`;
    expect(isValidKoreanBizNo(wrong)).toBe(false);
    expect(isValidKoreanBizNo('000-00-00000')).toBe(false);
  });

  it('validates Luhn credit cards and rejects non-Luhn / repetitive numbers', () => {
    expect(isValidLuhn('4242-4242-4242-4242')).toBe(true);
    expect(isValidLuhn('4242-4242-4242-4243')).toBe(false);
    expect(isValidLuhn('0000000000000000')).toBe(false);
  });

  it('validates ISO 13616 IBAN mod-97', () => {
    expect(isValidIban('DE89 3704 0044 0532 0130 00')).toBe(true);
    expect(isValidIban('DE89 3704 0044 0532 0130 01')).toBe(false);
  });

  it('validates IPv4 octets strictly', () => {
    expect(isValidIpv4('10.24.88.142')).toBe(true);
    expect(isValidIpv4('256.1.1.1')).toBe(false);
    expect(isValidIpv4('192.168.01.1')).toBe(false);
  });
});

describe('detectPiiInText', () => {
  const allCats = new Set<PiiCategory>([
    'kr_rrn',
    'kr_bizno',
    'kr_phone',
    'us_ssn',
    'credit_card',
    'email',
    'intl_phone',
    'iban',
    'ipv4',
    'api_key',
    'custom',
  ]);

  it('detects all Korean, global, and secret categories without leaking raw values in preview', () => {
    const rrn = makeValidRrn('900101', 1);
    const biz = makeValidBizNo('220816251');
    const line = [
      `RRN ${rrn}`,
      `BIZ ${biz}`,
      'TEL 010-4829-1034',
      'SSN 123-45-6789',
      'CARD 4242-4242-4242-4242',
      'MAIL alice.park@acme.example',
      'IBAN DE89370400440532013000',
      'IP 10.24.88.142',
      'KEY sk-proj-ZeroLeakDemoKey998877665544332211',
      'SECRET ProjectApollo',
    ].join(' | ');

    const matches = detectPiiInText(line, allCats, [
      { id: 'r1', pattern: 'ProjectApollo', isRegex: false, enabled: true },
    ]);

    const cats = matches.map((m) => m.category);
    expect(cats).toContain('kr_rrn');
    expect(cats).toContain('kr_bizno');
    expect(cats).toContain('kr_phone');
    expect(cats).toContain('us_ssn');
    expect(cats).toContain('credit_card');
    expect(cats).toContain('email');
    expect(cats).toContain('iban');
    expect(cats).toContain('ipv4');
    expect(cats).toContain('api_key');
    expect(cats).toContain('custom');

    for (const m of matches) {
      expect(m.maskedPreview).not.toContain('4829-1034');
      expect(m.maskedPreview).not.toContain('998877665544332211');
      expect(m.maskedPreview).not.toContain('ProjectApollo');
    }
  });

  it('ignores version strings like v1.2.3.4 and invalid SSN prefixes like 000-12-3456', () => {
    const matches = detectPiiInText('Release v1.2.3.4 fake SSN 000-12-3456', allCats, []);
    expect(matches).toHaveLength(0);
  });
});
