import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export function computeValidRrn(prefix6: string, genderDigit: number, mid5 = '23456'): string {
  const base12 = `${prefix6}${genderDigit}${mid5}`;
  const weights = [2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4, 5];
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(base12[i]) * weights[i];
  }
  const base = genderDigit >= 5 ? 13 : 11;
  const check = (base - (sum % 11)) % 10;
  return `${prefix6}-${genderDigit}${mid5}${check}`;
}

export function computeValidBizNo(prefix9: string): string {
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(prefix9[i]) * weights[i];
  }
  sum += Math.floor((Number(prefix9[8]) * 5) / 10);
  const check = (10 - (sum % 10)) % 10;
  return `${prefix9.slice(0, 3)}-${prefix9.slice(3, 5)}-${prefix9.slice(5, 9)}${check}`;
}

export async function generateConfidentialSamplePdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const syntheticRrn = computeValidRrn('900101', 1);
  const syntheticBizNo = computeValidBizNo('220816251');

  const dark = rgb(0.08, 0.11, 0.18);
  const slate = rgb(0.28, 0.33, 0.42);
  const accent = rgb(0.02, 0.46, 0.34);

  // Page 1: HR & Korean PII
  const p1 = doc.addPage([595.28, 841.89]);
  p1.drawText('CONFIDENTIAL HR & VENDOR SETTLEMENT MEMO (PAGE 1/4)', {
    x: 48,
    y: 775,
    size: 14,
    font: bold,
    color: dark,
  });
  p1.drawText('Synthetic test document for local ZeroLeak PDF verification', {
    x: 48,
    y: 752,
    size: 10,
    font,
    color: accent,
  });

  const p1Lines = [
    'Employee Name: Kim Minsoo (Senior Platform Engineer)',
    `Korean RRN: ${syntheticRrn}`,
    `Partner Business Reg No: ${syntheticBizNo}`,
    'Korean Mobile Contact: 010-4829-1034',
    'Corporate Email: minsoo.kim@acme-payroll.example',
    'Notice: Verify all numbers are masked before external audit submission.',
  ];
  p1Lines.forEach((line, idx) => {
    p1.drawText(line, { x: 48, y: 695 - idx * 32, size: 11.5, font, color: dark });
  });

  // Page 2: Global Banking & US SSN
  const p2 = doc.addPage([595.28, 841.89]);
  p2.drawText('TREASURY & GLOBAL CONTRACTOR PAYOUTS (PAGE 2/4)', {
    x: 48,
    y: 775,
    size: 14,
    font: bold,
    color: dark,
  });
  const p2Lines = [
    'US Contractor SSN: 123-45-6789',
    'Corporate Settlement Card: 4242-4242-4242-4242',
    'EU Settlement IBAN: DE89370400440532013000',
    'US Emergency Line: +1-415-555-0192',
    'Finance Approver: finance.ops@global-ledger.example',
  ];
  p2Lines.forEach((line, idx) => {
    p2.drawText(line, { x: 48, y: 695 - idx * 32, size: 11.5, font, color: dark });
  });

  // Page 3: DevOps Credentials & Internal IPs
  const p3 = doc.addPage([595.28, 841.89]);
  p3.drawText('PRODUCTION INFRASTRUCTURE HANDOFF (PAGE 3/4)', {
    x: 48,
    y: 775,
    size: 14,
    font: bold,
    color: dark,
  });
  const p3Lines = [
    'Primary Bastion Host IP: 10.24.88.142',
    'OpenAI Staging Key: sk-proj-ZeroLeakDemoKey998877665544332211',
    'AWS IAM Access Key: AKIAIOSFODNN7EXAMPLE',
    'Incident Escalation Email: sre-oncall@infra-core.example',
  ];
  p3Lines.forEach((line, idx) => {
    p3.drawText(line, { x: 48, y: 695 - idx * 32, size: 11.5, font, color: dark });
  });

  // Page 4: Pro Gate Preview Page
  const p4 = doc.addPage([595.28, 841.89]);
  p4.drawText('EXECUTIVE SIGN-OFF & ARCHIVE APPENDIX (PAGE 4/4)', {
    x: 48,
    y: 775,
    size: 14,
    font: bold,
    color: dark,
  });
  p4.drawText('Free tier exports pages 1-3; Pro unlocks unlimited pages and batch export.', {
    x: 48,
    y: 745,
    size: 10.5,
    font,
    color: slate,
  });
  p4.drawText('Executive Contact: board-audit@acme-payroll.example', {
    x: 48,
    y: 690,
    size: 11.5,
    font,
    color: dark,
  });

  // Deliberately embed dirty forensic metadata to showcase Metadata Scrubber
  doc.setTitle('CONFIDENTIAL_Salary_And_API_Credentials_2026');
  doc.setAuthor('Kim Minsoo (HR Dept)');
  doc.setSubject('Q4 Payroll, Contractor SSNs, and Cloud Secrets');
  doc.setKeywords(['confidential', 'ssn', 'payroll', 'credentials']);
  doc.setCreator('Internal ERP v4.2');
  doc.setProducer('Acme Desktop PDF Writer 2026');

  return doc.save();
}
