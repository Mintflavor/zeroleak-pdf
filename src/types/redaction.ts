export type Locale = 'en' | 'ko';

export type PiiCategory =
  | 'kr_rrn'
  | 'kr_bizno'
  | 'kr_phone'
  | 'us_ssn'
  | 'credit_card'
  | 'email'
  | 'intl_phone'
  | 'iban'
  | 'ipv4'
  | 'api_key'
  | 'custom'
  | 'manual';

export interface CustomRule {
  id: string;
  pattern: string;
  isRegex: boolean;
  caseSensitive?: boolean;
  enabled: boolean;
}

export interface RedactionBox {
  id: string;
  pageIndex: number;
  /** Normalized top-left coordinates in [0..1] */
  x: number;
  y: number;
  w: number;
  h: number;
  category: PiiCategory;
  /** Masked preview string; raw secrets are never stored or logged */
  maskedPreview: string;
  enabled: boolean;
}

export interface PdfMetadataInfo {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string;
  modDate: string;
  hasXmpMetadata: boolean;
  annotationCount: number;
  pageCount: number;
  fileSizeBytes: number;
}

export type RedactionFillColor = '#000000' | '#FFFFFF' | '#1e293b';

export type CompressionFormat = 'jpeg' | 'png';

export interface RedactionStyle {
  fillColor: RedactionFillColor;
  showStamp: boolean;
  stampText: string;
}

export interface ExportOptions {
  dpi: 150 | 250 | 300;
  format: CompressionFormat;
  style: RedactionStyle;
  maxPagesLimit: number;
}

export interface VerificationReport {
  selectableTextChars: number;
  remainingAnnotations: number;
  metadataScrubbed: boolean;
  pagesProcessed: number;
  totalSourcePages: number;
  redactionsApplied: number;
  outputBytesLength: number;
  verifiedAtIso: string;
  sha256Hex: string;
}

export interface LicenseState {
  active: boolean;
  plan: 'free' | 'pro_lifetime' | 'pro_monthly';
  provider: 'polar' | 'lemonsqueezy' | 'gumroad' | 'none';
  licenseKeyMasked: string;
  licenseKey: string;
  instanceId?: string;
  customerEmail?: string;
  activatedAtIso?: string;
  lastValidatedIso?: string;
}

export interface BatchFileItem {
  id: string;
  fileName: string;
  bytes: Uint8Array;
  pageCount: number;
  metadata: PdfMetadataInfo;
  boxesByPage: Record<number, RedactionBox[]>;
  status: 'ready' | 'processing' | 'done' | 'error';
  errorMessage?: string;
}

export interface RawTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
