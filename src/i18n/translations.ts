import type { Locale, PiiCategory } from '../types/redaction';

export interface TranslationBundle {
  brandName: string;
  brandSub: string;
  nav: {
    zeroUploadBadge: string;
    bytesUploaded: string;
    openMetadata: string;
    privacyProof: string;
    pricingPro: string;
    pricingComingSoon: string;
    proActiveBadge: string;
    exportBtn: string;
    switchLangLabel: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    headlineHighlight: string;
    subheadline: string;
    dropTitle: string;
    dropSubtitle: string;
    selectFilesBtn: string;
    sampleBtn: string;
    sampleCaption: string;
    loadingDoc: string;
    trustPills: [string, string, string, string];
  };
  workspace: {
    tabs: {
      pages: string;
      metadata: string;
      batch: string;
    };
    backToHome: string;
    addFiles: string;
    pageLabel: string;
    proPageLock: string;
    metadataTitle: string;
    metadataDesc: string;
    metadataCleanNote: string;
    metadataFields: {
      title: string;
      author: string;
      subject: string;
      keywords: string;
      creator: string;
      producer: string;
      creationDate: string;
      modDate: string;
      xmp: string;
      annotations: string;
    };
    emptyValue: string;
    detectedYes: string;
    detectedNo: string;
    toolbar: {
      zoomFit: string;
      undo: string;
      redo: string;
      previewBurned: string;
      drawHint: string;
      deleteSelected: string;
      clearPage: string;
    };
    rightPanel: {
      koreanPiiTitle: string;
      globalPiiTitle: string;
      selectAll: string;
      deselectAll: string;
      customTitle: string;
      customPlaceholder: string;
      customRegexLabel: string;
      customAddBtn: string;
      customFreeCapNotice: string;
      presetTitle: string;
      presetProNotice: string;
      outputTitle: string;
      fillColor: string;
      colorBlack: string;
      colorWhite: string;
      colorSlate: string;
      stampLabel: string;
      stampDefaultText: string;
      dpiLabel: string;
      dpi150Free: string;
      dpi250Pro: string;
      dpi300Pro: string;
      formatLabel: string;
      formatJpeg: string;
      formatPng: string;
      burnBtn: string;
      burnFirst3Btn: string;
      batchExportBtn: string;
      burningProgress: string;
      freeLimitBanner: string;
      upgradeCta: string;
      activeMatches: string;
    };
  };
  categories: Record<PiiCategory, string>;
  verification: {
    title: string;
    subtitle: string;
    passedBadge: string;
    checks: {
      selectableText: string;
      annotations: string;
      metadata: string;
      pagesProcessed: string;
      redactionsApplied: string;
      fileSize: string;
      sha256: string;
    };
    truncatedNote: string;
    downloadAgain: string;
    downloadAuditPdf: string;
    downloadAuditJson: string;
    proAuditHint: string;
    disclaimer: string;
    closeBtn: string;
  };
  pricing: {
    title: string;
    subtitle: string;
    lifetimeTitle: string;
    lifetimeDesc: string;
    lifetimeCta: string;
    monthlyTitle: string;
    monthlyDesc: string;
    monthlyCta: string;
    bestValue: string;
    freeCol: string;
    proCol: string;
    features: Array<{ label: string; free: string; pro: string }>;
    legalNotice: string;
    checkoutNotConfigured: string;
    comingSoonBadge: string;
    comingSoonBanner: string;
    comingSoonCta: string;
    comingSoonFeedback: string;
    comingSoonLicenseNote: string;
    betaLegalNotice: string;
    activateTitle: string;
    activatePlaceholder: string;
    activateBtn: string;
    activating: string;
    deactivateBtn: string;
    activatedMessage: string;
    invalidLicenseError: string;
  };
  seo: {
    comparisonTitle: string;
    comparisonSub: string;
    fakeTitle: string;
    fakeDesc: string;
    fakeBullets: [string, string, string];
    burnTitle: string;
    burnDesc: string;
    burnBullets: [string, string, string];
    piiTableTitle: string;
    piiTableSub: string;
    piiRows: Array<{ type: string; region: string; validation: string; example: string }>;
    devtoolsTitle: string;
    devtoolsSteps: [string, string, string];
    faqTitle: string;
    faqs: Array<{ q: string; a: string }>;
    footerCopy: string;
    footerLinks: {
      home: string;
      korean: string;
      metadata: string;
      proof: string;
      privacy: string;
      terms: string;
      licenses: string;
    };
  };
}

export const TRANSLATIONS: Record<Locale, TranslationBundle> = {
  en: {
    brandName: 'ZeroLeak PDF',
    brandSub: 'Local Pixel-Burn Redactor',
    nav: {
      zeroUploadBadge: '0 Bytes Uploaded',
      bytesUploaded: 'Network Uploads: 0 B',
      openMetadata: 'Metadata Stripper',
      privacyProof: 'Privacy Proof',
      pricingPro: 'Upgrade Pro',
      pricingComingSoon: 'Pro (Soon)',
      proActiveBadge: 'Pro License Active',
      exportBtn: 'Burn & Export PDF',
      switchLangLabel: '한국어',
    },
    hero: {
      eyebrow: '100% Browser-Local · Strict CSP · True Pixel Destruction',
      headline: 'Permanently Redact PDFs Without',
      headlineHighlight: 'Uploading a Single Byte.',
      subheadline:
        'Auto-detect Korean & Global PII (SSN, RRN, Credit Cards, IBAN, API Keys), strip hidden author metadata, and raster-burn redactions directly into pixels so text can never be copied underneath.',
      dropTitle: 'Drop confidential PDF(s) here',
      dropSubtitle: 'Processed entirely in browser RAM via WebAssembly & Canvas. Zero server contact.',
      selectFilesBtn: 'Select PDF File(s)',
      sampleBtn: 'Try 4-Page Confidential Sample PDF',
      sampleCaption: 'Includes synthetic RRN, SSN, Visa, API Keys & dirty author metadata',
      loadingDoc: 'Scanning document locally...',
      trustPills: [
        'Zero Server Upload (CSP Locked)',
        'True Pixel-Burn (0 Text Left)',
        'Global + Korean PII Checksums',
        'Offline PWA Capable',
      ],
    },
    workspace: {
      tabs: {
        pages: 'Pages',
        metadata: 'Metadata',
        batch: 'Batch Queue',
      },
      backToHome: 'Close File',
      addFiles: '+ Add PDF',
      pageLabel: 'Page',
      proPageLock: 'Pro',
      metadataTitle: 'Forensic Metadata Inspector',
      metadataDesc: 'Hidden document properties found in this PDF. Every field below is wiped clean on export.',
      metadataCleanNote: 'All metadata, XMP streams, and interactive annotations are removed during pixel-burn rebuild.',
      metadataFields: {
        title: 'Title',
        author: 'Author',
        subject: 'Subject',
        keywords: 'Keywords',
        creator: 'Creator App',
        producer: 'PDF Producer',
        creationDate: 'Created',
        modDate: 'Modified',
        xmp: 'Embedded XMP',
        annotations: 'Comments / Annotations',
      },
      emptyValue: '(empty)',
      detectedYes: 'Detected (Will Wipe)',
      detectedNo: 'None',
      toolbar: {
        zoomFit: 'Fit',
        undo: 'Undo',
        redo: 'Redo',
        previewBurned: 'Preview Burned Result',
        drawHint: 'Drag on page to draw manual redaction box • Click box to toggle',
        deleteSelected: 'Delete Selected',
        clearPage: 'Clear Page Boxes',
      },
      rightPanel: {
        koreanPiiTitle: 'Korean PII Detectors',
        globalPiiTitle: 'Global & Developer Secrets',
        selectAll: 'All On',
        deselectAll: 'All Off',
        customTitle: 'Custom Keyword / Regex',
        customPlaceholder: 'e.g., Project Apollo or \\bEMP-\\d{4}\\b',
        customRegexLabel: 'Regex',
        customAddBtn: 'Add',
        customFreeCapNotice: 'Free tier supports 1 custom term. Upgrade to Pro for unlimited terms.',
        presetTitle: 'One-Click Presets (Pro)',
        presetProNotice: 'Upgrade to Pro for Financial, HR & DevOps redaction presets.',
        outputTitle: 'Pixel-Burn Output Settings',
        fillColor: 'Mask Color',
        colorBlack: 'Black',
        colorWhite: 'White',
        colorSlate: 'Slate',
        stampLabel: 'Print [REDACTED] stamp',
        stampDefaultText: 'REDACTED',
        dpiLabel: 'Render DPI',
        dpi150Free: '150 DPI (Free)',
        dpi250Pro: '250 DPI (Pro)',
        dpi300Pro: '300 DPI (Pro)',
        formatLabel: 'Encoding',
        formatJpeg: 'Compact JPEG',
        formatPng: 'Lossless PNG',
        burnBtn: 'Burn & Download Clean PDF',
        burnFirst3Btn: 'Burn First 3 Pages (Free)',
        batchExportBtn: 'Burn All & Download ZIP (Pro)',
        burningProgress: 'Raster-burning page',
        freeLimitBanner: 'This PDF has more than 3 pages. Free tier exports pages 1-3.',
        upgradeCta: 'Unlock Unlimited Pages & Batch',
        activeMatches: 'active redactions',
      },
    },
    categories: {
      kr_rrn: 'Korean RRN (주민번호)',
      kr_bizno: 'KR Business No (사업자번호)',
      kr_phone: 'KR Phone (전화/휴대폰)',
      us_ssn: 'US SSN',
      credit_card: 'Credit Card (Luhn)',
      email: 'Email Address',
      intl_phone: 'Intl Phone',
      iban: 'IBAN Bank Account',
      ipv4: 'IPv4 Address',
      api_key: 'API Keys / Tokens',
      custom: 'Custom Rule',
      manual: 'Manual Box',
    },
    verification: {
      title: 'Forensic Verification Passed',
      subtitle: 'Your clean PDF was rebuilt from flattened pixels and re-verified locally.',
      passedBadge: '0 SELECTABLE TEXT VERIFIED',
      checks: {
        selectableText: 'Selectable Text Characters Left',
        annotations: 'Remaining Hidden Annotations',
        metadata: 'Author & XMP Metadata Scrubbed',
        pagesProcessed: 'Pages Burned',
        redactionsApplied: 'Redaction Boxes Applied',
        fileSize: 'Clean File Size',
        sha256: 'SHA-256 Fingerprint',
      },
      truncatedNote: 'Free tier exported the first 3 pages. Upgrade to Pro to burn all pages of this document.',
      downloadAgain: 'Download Clean PDF Again',
      downloadAuditPdf: 'Download Verification Report (PDF)',
      downloadAuditJson: 'Download Audit Log (JSON)',
      proAuditHint: 'Local Verification PDF & JSON audit logs are included with Pro.',
      disclaimer:
        'Technical check only (not legal advice). Please visually inspect all pages before sharing.',
      closeBtn: 'Done',
    },
    pricing: {
      title: 'Simple, Transparent Pricing',
      subtitle: 'Pay once to own forever, or subscribe while working on high-volume redactions.',
      lifetimeTitle: 'Pro Lifetime',
      lifetimeDesc: 'One-time payment. Unlimited local redactions forever.',
      lifetimeCta: 'Get Lifetime ($19)',
      monthlyTitle: 'Pro Monthly',
      monthlyDesc: 'Cancel anytime. Full batch & 300 DPI access.',
      monthlyCta: 'Start Monthly ($9/mo)',
      bestValue: 'MOST POPULAR',
      freeCol: 'Free',
      proCol: 'Pro',
      features: [
        { label: '100% Zero-Upload Pixel-Burn', free: 'Included', pro: 'Included' },
        { label: 'All Global + Korean PII Checksums', free: 'Included', pro: 'Included' },
        { label: 'Metadata & XMP Scrubber', free: 'Included', pro: 'Included' },
        { label: 'Pages per PDF', free: 'Up to 3 pages', pro: 'Unlimited' },
        { label: 'Export Resolution', free: '150 DPI', pro: 'Up to 300 DPI' },
        { label: 'Custom Regex / Terms', free: '1 active term', pro: 'Unlimited + Presets' },
        { label: 'Batch Multi-PDF ZIP Export', free: '—', pro: 'Included' },
        { label: 'Local Verification Report (PDF/JSON)', free: '—', pro: 'Included' },
      ],
      legalNotice:
        'Billed in USD via Polar.sh (Merchant of Record); VAT/sales tax calculated at checkout. Monthly plans auto-renew until canceled anytime. 14-day refund policy applies.',
      checkoutNotConfigured:
        'Checkout URL is not configured yet. Store owner: paste your Polar.sh Checkout Link and Organization ID in src/config/monetization.ts.',
      comingSoonBadge: 'PUBLIC BETA · COMING SOON',
      comingSoonBanner:
        'ZeroLeak PDF is currently in public beta. Free local redaction (up to 3 pages, 150 DPI) works immediately without an account. Paid Pro plans are coming soon.',
      comingSoonCta: 'Coming Soon',
      comingSoonFeedback: 'Request features or report bugs on GitHub Issues',
      comingSoonLicenseNote:
        'License key activation is paused during public beta and will open when Pro launches.',
      betaLegalNotice:
        'No payments are collected during public beta. Future monetization (optional Pro plans or landing-page ads) will be announced with updated terms before activation.',
      activateTitle: 'Already have a license key?',
      activatePlaceholder: 'Enter Polar license key',
      activateBtn: 'Activate Pro',
      activating: 'Verifying...',
      deactivateBtn: 'Deactivate License',
      activatedMessage: 'Pro License verified and active on this browser.',
      invalidLicenseError: 'License key could not be verified. Check the key or internet connection.',
    },
    seo: {
      comparisonTitle: 'Why Black Boxes Alone Leak Your Secrets',
      comparisonSub: 'Drawing rectangles over PDF text in standard viewers only hides text visually—anyone can copy-paste underneath.',
      fakeTitle: 'Overlay Masking (Unsafe)',
      fakeDesc: 'Text layer remains intact inside the PDF stream. Cmd+A / Ctrl+C extracts hidden numbers instantly.',
      fakeBullets: [
        'Underlying text stays searchable and copyable',
        'Author name, company software & edit history stay embedded',
        'Cloud converters upload raw files to remote servers',
      ],
      burnTitle: 'ZeroLeak Pixel-Burn (Permanent)',
      burnDesc: 'Each page is rasterized at high DPI, burned solid over PII coordinates, and rebuilt into a fresh zero-metadata PDF.',
      burnBullets: [
        '0 selectable text characters remain anywhere under masked zones',
        'All Info dictionary, XMP, and hidden annotations wiped',
        'Enforced by browser Content-Security-Policy (CSP)',
      ],
      piiTableTitle: 'Checksum-Verified PII Detection Engine',
      piiTableSub: 'Reduces false positives by validating mathematical check digits locally before flagging sensitive numbers.',
      piiRows: [
        { type: 'Korean RRN (주민등록번호)', region: 'Korea', validation: 'Calendar date + Official mod-11 checksum', example: '900101-*******' },
        { type: 'KR Business Reg No (사업자번호)', region: 'Korea', validation: 'NTS 10-digit weight checksum', example: '220-81-*****' },
        { type: 'Credit / Debit Cards', region: 'Global', validation: 'Luhn mod-10 checksum (13-19 digits)', example: '4111-****-****-1111' },
        { type: 'IBAN Bank Account', region: 'EU / Global', validation: 'ISO 13616 mod-97 check', example: 'DE89 **** **** **00' },
        { type: 'US SSN & Intl Phones', region: 'US / Global', validation: 'Strict area/group boundary rules', example: '***-**-6789' },
        { type: 'API Keys & Tokens', region: 'DevOps', validation: 'OpenAI, AWS AKIA, GitHub ghp_, JWT', example: 'sk-proj-********' },
      ],
      devtoolsTitle: 'Verify Zero-Upload Yourself in 10 Seconds',
      devtoolsSteps: [
        'Open Chrome DevTools (F12 or Cmd+Option+I) and select the Network tab.',
        'Load the 4-page Confidential Sample PDF or drop your own contract.',
        'Run PII detection, burn redactions, and export—notice 0 KB transmitted to any external server.',
      ],
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          q: 'Are my PDF files ever uploaded to a server?',
          a: 'Never. All parsing, PII scanning, canvas pixel-burning, and PDF rebuilding happen 100% inside your browser tab. Our strict Content-Security-Policy (CSP) blocks outbound data uploads.',
        },
        {
          q: 'Can someone undo or copy text under the black bars?',
          a: 'No. Unlike overlay redaction tools, ZeroLeak PDF flattens each page into raster pixels after burning opaque rectangles into the pixel buffer, then builds a brand-new PDF with zero underlying text layer.',
        },
        {
          q: 'Does it work for scanned PDFs or only text PDFs?',
          a: 'Auto-detection scans selectable text layers, while manual drag-to-redact boxes work on both text PDFs and scanned image PDFs—both are permanently pixel-burned on export.',
        },
        {
          q: 'When will Pro features (unlimited pages & 300 DPI) be available?',
          a: 'Pro plans ($19 Lifetime / $9 per month planned) are coming soon after the public beta. During beta, free local redaction up to 3 pages at 150 DPI works immediately with no sign-up.',
        },
      ],
      footerCopy: 'ZeroLeak PDF — Client-Side PDF Redaction & Metadata Sanitizer. All document processing stays on your device.',
      footerLinks: {
        home: 'Redactor App',
        korean: '한국어 (Korean)',
        metadata: 'Metadata Stripper',
        proof: 'Privacy Architecture',
        privacy: 'Privacy',
        terms: 'Terms',
        licenses: 'Licenses',
      },
    },
  },
  ko: {
    brandName: 'ZeroLeak PDF',
    brandSub: '무업로드 로컬 마스킹·메타데이터 제거',
    nav: {
      zeroUploadBadge: '서버 전송 0 Bytes',
      bytesUploaded: '외부 전송: 0 B',
      openMetadata: '메타데이터 제거',
      privacyProof: '보안 검증',
      pricingPro: 'Pro 업그레이드',
      pricingComingSoon: 'Pro (준비 중)',
      proActiveBadge: 'Pro 라이선스 활성',
      exportBtn: '완전 소각 내보내기',
      switchLangLabel: 'English',
    },
    hero: {
      eyebrow: '서버 업로드 0% · CSP 보안 잠금 · 픽셀 소각 방식',
      headline: '단 1바이트도 서버로 보내지 않고',
      headlineHighlight: 'PDF 개인정보를 영구 삭제하세요.',
      subheadline:
        '주민등록번호·사업자등록번호·신용카드·API 키를 체크섬 검증으로 자동 탐지하고, 작성자 메타데이터까지 삭제한 뒤 픽셀로 완전히 덧칠해 복사·복원이 불가능한 새 PDF로 재빌드합니다.',
      dropTitle: '기밀 PDF 파일을 여기에 끌어다 놓으세요',
      dropSubtitle: '모든 처리는 브라우저 메모리(WebAssembly & Canvas) 내에서만 실행됩니다.',
      selectFilesBtn: 'PDF 파일 선택',
      sampleBtn: '4페이지 기밀 샘플 PDF로 바로 테스트',
      sampleCaption: '가상 주민번호·사업자번호·신용카드·API 키 및 작성자 메타데이터 포함',
      loadingDoc: '문서를 로컬에서 분석 중...',
      trustPills: [
        '서버 업로드 0% (CSP 차단)',
        '픽셀 소각 (추출 텍스트 0자)',
        '한국형·글로벌 PII 체크섬 검증',
        '오프라인 PWA 지원',
      ],
    },
    workspace: {
      tabs: {
        pages: '페이지',
        metadata: '메타데이터',
        batch: '일괄 작업',
      },
      backToHome: '파일 닫기',
      addFiles: '+ 파일 추가',
      pageLabel: '페이지',
      proPageLock: 'Pro',
      metadataTitle: '포렌식 메타데이터 검사기',
      metadataDesc: 'PDF 내부에 숨겨진 작성자·도구 정보입니다. 내보내기 시 아래 모든 항목이 완전히 삭제됩니다.',
      metadataCleanNote: '픽셀 소각 재빌드 과정에서 문서 정보, XMP 스트림, 주석/메모가 모두 제거됩니다.',
      metadataFields: {
        title: '제목 (Title)',
        author: '작성자 (Author)',
        subject: '주제 (Subject)',
        keywords: '키워드 (Keywords)',
        creator: '작성 프로그램',
        producer: 'PDF 생성기',
        creationDate: '생성 일시',
        modDate: '수정 일시',
        xmp: '숨겨진 XMP 메타데이터',
        annotations: '주석 / 숨은 메모',
      },
      emptyValue: '(없음)',
      detectedYes: '감지됨 (삭제 예정)',
      detectedNo: '없음',
      toolbar: {
        zoomFit: '맞춤',
        undo: '실행 취소',
        redo: '다시 실행',
        previewBurned: '소각 결과 미리보기',
        drawHint: '화면을 드래그해 수동 가림 영역 추가 • 박스 클릭 시 활성/해제',
        deleteSelected: '선택 영역 삭제',
        clearPage: '현재 페이지 초기화',
      },
      rightPanel: {
        koreanPiiTitle: '한국형 개인정보 탐지',
        globalPiiTitle: '글로벌 PII 및 개발자 시크릿',
        selectAll: '전체 선택',
        deselectAll: '전체 해제',
        customTitle: '사용자 지정 키워드 / 정규식',
        customPlaceholder: '예: 대외비 또는 \\bEMP-\\d{4}\\b',
        customRegexLabel: '정규식',
        customAddBtn: '추가',
        customFreeCapNotice: '무료 버전은 사용자 규칙 1개까지 지원합니다. Pro에서 무제한 사용 가능합니다.',
        presetTitle: '원클릭 프리셋 (Pro)',
        presetProNotice: 'Pro 업그레이드 시 인사·계약·인프라 전용 프리셋이 제공됩니다.',
        outputTitle: '픽셀 소각 출력 설정',
        fillColor: '마스킹 색상',
        colorBlack: '검정',
        colorWhite: '흰색',
        colorSlate: '다크 슬레이트',
        stampLabel: '[비공개] 스탬프 인쇄',
        stampDefaultText: '비공개',
        dpiLabel: '출력 해상도 (DPI)',
        dpi150Free: '150 DPI (무료)',
        dpi250Pro: '250 DPI (Pro)',
        dpi300Pro: '300 DPI (Pro)',
        formatLabel: '압축 포맷',
        formatJpeg: '고효율 JPEG',
        formatPng: '무손실 PNG',
        burnBtn: '픽셀 소각 & 보안 PDF 다운로드',
        burnFirst3Btn: '처음 3페이지 소각 다운로드 (무료)',
        batchExportBtn: '전체 일괄 소각 ZIP 다운로드 (Pro)',
        burningProgress: '픽셀 소각 처리 중',
        freeLimitBanner: '4페이지 이상 문서입니다. 무료 버전은 1-3페이지를 내보냅니다.',
        upgradeCta: '무제한 페이지 · 일괄 처리 잠금 해제',
        activeMatches: '개 마스킹 활성',
      },
    },
    categories: {
      kr_rrn: '주민등록번호',
      kr_bizno: '사업자등록번호',
      kr_phone: '한국 전화·휴대폰',
      us_ssn: '미국 SSN',
      credit_card: '신용카드 (Luhn 검증)',
      email: '이메일 주소',
      intl_phone: '해외 전화번호',
      iban: 'IBAN 계좌번호',
      ipv4: 'IPv4 주소',
      api_key: 'API 키 / 토큰',
      custom: '사용자 지정 규칙',
      manual: '수동 지정 박스',
    },
    verification: {
      title: '포렌식 무결성 검증 완료',
      subtitle: '새로 생성된 PDF를 로컬에서 다시 열어 텍스트 잔존 여부를 직접 확인했습니다.',
      passedBadge: '잔존 텍스트 0자 검증 완료',
      checks: {
        selectableText: '복사 가능한 잔존 텍스트',
        annotations: '잔존 주석 / 숨김 레이어',
        metadata: '작성자·XMP 메타데이터 소거',
        pagesProcessed: '소각 완료 페이지',
        redactionsApplied: '적용된 마스킹 박스',
        fileSize: '최종 파일 크기',
        sha256: 'SHA-256 무결성 해시',
      },
      truncatedNote: '무료 버전 기준 처음 3페이지만 저장되었습니다. 전체 페이지 저장은 Pro 라이선스가 필요합니다.',
      downloadAgain: '보안 PDF 다시 다운로드',
      downloadAuditPdf: '로컬 검증 리포트 (PDF)',
      downloadAuditJson: '검증 로그 다운로드 (JSON)',
      proAuditHint: '로컬 검증 리포트 PDF 및 JSON 로그는 Pro 라이선스에 포함됩니다.',
      disclaimer:
        '로컬 기술 검증 결과이며 법적 인증이 아닙니다. 외부 공유 전 모든 페이지를 육안으로 확인하세요.',
      closeBtn: '닫기',
    },
    pricing: {
      title: '투명한 요금제',
      subtitle: '한 번 결제로 평생 소장하거나, 필요한 기간만 월 구독으로 이용하세요.',
      lifetimeTitle: 'Pro 평생 라이선스',
      lifetimeDesc: '1회 결제. 무제한 페이지, 일괄 처리, 300 DPI 평생 사용.',
      lifetimeCta: '평생권 구매 ($19)',
      monthlyTitle: 'Pro 월간 구독',
      monthlyDesc: '언제든 해지 가능. 대량 PDF 일괄 소각 작업에 적합.',
      monthlyCta: '월간 시작 ($9/월)',
      bestValue: 'BEST VALUE',
      freeCol: '무료 (Free)',
      proCol: 'Pro',
      features: [
        { label: '서버 업로드 0% 로컬 픽셀 소각', free: '포함', pro: '포함' },
        { label: '한국형(주민·사업자) + 글로벌 PII 자동 탐지', free: '포함', pro: '포함' },
        { label: '메타데이터 · XMP · 주석 완전 삭제', free: '포함', pro: '포함' },
        { label: '문서당 페이지 제한', free: '최대 3페이지', pro: '무제한' },
        { label: '출력 해상도 (DPI)', free: '150 DPI', pro: '최대 300 DPI' },
        { label: '사용자 지정 키워드/정규식', free: '1개 활성', pro: '무제한 + 프리셋' },
        { label: '여러 PDF 일괄 소각 & ZIP 저장', free: '—', pro: '포함' },
        { label: '로컬 검증 리포트 (PDF/JSON)', free: '—', pro: '포함' },
      ],
      legalNotice:
        '결제는 해외 MoR(Polar.sh)을 통해 USD로 청구되며 부가세·세금은 결제창에 표시됩니다(원화 표기는 참고용). 월간 구독은 해지 전까지 자동 갱신되며 언제든 해지 가능, 14일 환불 정책 및 법정 청약철회권이 적용됩니다.',
      checkoutNotConfigured:
        '결제 링크가 아직 설정되지 않았습니다. 운영자는 src/config/monetization.ts에 Polar.sh 체크아웃 링크와 Organization ID를 입력하세요.',
      comingSoonBadge: '공개 베타 · 출시 준비 중',
      comingSoonBanner:
        '현재 ZeroLeak PDF는 공개 베타 기간입니다. 무료 플랜(최대 3페이지 · 150 DPI)은 가입 없이 바로 사용할 수 있으며, Pro 유료 결제는 출시 준비 중입니다.',
      comingSoonCta: '출시 준비 중',
      comingSoonFeedback: '기능 제안 · 버그 제보 (GitHub Issues)',
      comingSoonLicenseNote:
        '공개 베타 기간에는 라이선스 키 활성화가 일시 비활성화되어 있으며 Pro 정식 출시 시 열립니다.',
      betaLegalNotice:
        '공개 베타 기간 중에는 결제가 청구되지 않습니다. 추후 유료 플랜 또는 광고 도입 시 사전에 약관을 갱신해 안내합니다.',
      activateTitle: '이미 라이선스 키가 있으신가요?',
      activatePlaceholder: 'Polar 라이선스 키 입력',
      activateBtn: 'Pro 활성화',
      activating: '확인 중...',
      deactivateBtn: '라이선스 해제',
      activatedMessage: 'Pro 라이선스가 이 브라우저에서 정상 인증되었습니다.',
      invalidLicenseError: '라이선스 키를 확인할 수 없습니다. 키 철자 또는 네트워크 연결을 확인하세요.',
    },
    seo: {
      comparisonTitle: '단순 검은 사각형 덮기가 위험한 이유',
      comparisonSub: '일반 PDF 편집기에서 검은 도형을 올려두는 방식은 화면만 가릴 뿐, 드래그·복사로 원본 개인정보가 그대로 노출됩니다.',
      fakeTitle: '단순 도형 덮기 (유출 위험)',
      fakeDesc: 'PDF 내부 텍스트 레이어가 그대로 남아 있어 Ctrl+A / 복사 시 가려진 주민번호와 급여 내역이 추출됩니다.',
      fakeBullets: [
        '마스킹 아래 원본 텍스트 검색·복사 가능',
        '작성자 이름, 사내 PC 소프트웨어 정보 및 수정 이력 잔존',
        '온라인 무료 웹툴 사용 시 기밀 문서가 해외 서버에 업로드됨',
      ],
      burnTitle: 'ZeroLeak 픽셀 소각 (영구 파기)',
      burnDesc: '각 페이지를 고해상도 이미지로 렌더링한 뒤 픽셀 버퍼 자체를 영구 덮어쓰고, 텍스트 레이어가 없는 새 PDF로 재생성합니다.',
      burnBullets: [
        '검증 결과 추출 가능한 텍스트 0자 확인',
        '문서 정보(Info), XMP 스트림, 숨은 주석 제거',
        'Content-Security-Policy(CSP)로 외부 서버 전송 원천 차단',
      ],
      piiTableTitle: '오탐을 줄이는 체크섬 기반 PII 탐지 엔진',
      piiTableSub: '단순 정규식 일치가 아니라 공식 검증 알고리즘을 통과한 번호만 선별해 업무 속도를 높입니다.',
      piiRows: [
        { type: '주민등록번호', region: '한국', validation: '생년월일 유효성 + 공식 가중치(mod-11) 검증', example: '900101-*******' },
        { type: '사업자등록번호', region: '한국', validation: '국세청 10자리 가중치 체크섬 검증', example: '220-81-*****' },
        { type: '신용/체크카드 번호', region: '글로벌', validation: 'Luhn mod-10 알고리즘 검증 (13-19자리)', example: '4111-****-****-1111' },
        { type: 'IBAN 은행 계좌', region: '유럽/해외', validation: 'ISO 13616 mod-97 체크섬 검증', example: 'DE89 **** **** **00' },
        { type: '미국 SSN / 전화번호', region: '글로벌', validation: '지역/그룹 코드 및 포맷 경계 검증', example: '***-**-6789' },
        { type: 'API 키 / 인증 토큰', region: '개발/인프라', validation: 'OpenAI, AWS AKIA, GitHub, JWT 패턴', example: 'sk-proj-********' },
      ],
      devtoolsTitle: '10초 만에 직접 확인하는 서버 업로드 0% 검증법',
      devtoolsSteps: [
        '크롬 개발자 도구(F12 또는 Cmd+Option+I)를 열고 Network(네트워크) 탭을 엽니다.',
        '4페이지 기밀 샘플 PDF를 불러오거나 보유한 계약서 PDF를 드롭합니다.',
        '자동 탐지 및 소각 다운로드를 실행한 뒤, 외부 서버로 전송된 데이터가 0 KB임을 확인하세요.',
      ],
      faqTitle: '자주 묻는 질문',
      faqs: [
        {
          q: '내 PDF 파일이 외부 서버로 업로드되나요?',
          a: '절대 업로드되지 않습니다. 파일 파싱, 개인정보 탐지, 픽셀 소각, 재빌드 전 과정이 브라우저 메모리 내에서만 실행되며 CSP 보안 헤더로 외부 전송을 차단합니다.',
        },
        {
          q: '검은 박스 아래의 글자를 누군가 복구하거나 복사할 수 있나요?',
          a: '픽셀로 덮인 영역의 원본 텍스트 레이어는 제거되어 복사할 수 없습니다. 단, 스캔 이미지나 미탐지 영역은 내보내기 전 사용자가 육안으로 확인해야 합니다.',
        },
        {
          q: '스캔된 이미지 PDF도 마스킹할 수 있나요?',
          a: '네. 텍스트 PDF는 자동 탐지와 수동 드래그가 모두 동작하며, 스캔 이미지 PDF도 마우스로 영역을 드래그해 동일하게 픽셀 소각 처리할 수 있습니다.',
        },
        {
          q: 'Pro 기능(무제한 페이지·300 DPI·일괄 ZIP)은 언제 열리나요?',
          a: '현재는 공개 베타 기간으로 무료 플랜(최대 3페이지 · 150 DPI)을 가입 없이 바로 사용할 수 있으며, Pro 요금제는 출시 준비 중입니다.',
        },
      ],
      footerCopy: 'ZeroLeak PDF — 서버 업로드 없는 브라우저 로컬 PDF 마스킹 및 메타데이터 제거 도구.',
      footerLinks: {
        home: 'English (EN)',
        korean: '한국어 홈',
        metadata: '메타데이터 제거기',
        proof: '보안 아키텍처',
        privacy: '개인정보 처리방침',
        terms: '이용약관',
        licenses: '오픈소스 고지',
      },
    },
  },
};
