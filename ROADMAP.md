# ZeroLeak PDF Roadmap

## Phase 1. GitHub Pages 공개 베타 전환 및 출시 (Current)
- [x] GitHub Pages 프로젝트 사이트 서브경로(`VITE_BASE_PATH`) 라우팅 및 `dist/.nojekyll` 반영
- [x] 무료 3페이지·150 DPI 제한 유지 + Pro 요금제 `Coming Soon / 출시 준비 중` 전환 (`billingPaused: true`)
- [x] 스튜디오 경로(`/studio/`, `/ko/`, `/metadata-stripper/`) `<meta>` CSP `connect-src 'self'` 무통신 잠금
- [x] `privacy.html` / `terms.html` 공개 베타·GitHub Issues 문의 창구 정비 (`[REPLACE BEFORE LAUNCH]` 제거)
- [ ] Public GitHub 저장소 생성, `main` 푸시 및 GitHub Actions → GitHub Pages 실배포
- [ ] 메인 랜딩(`/`) 한정 GA4 측정 ID 연결 및 Google Search Console 소유권 인증 · `sitemap.xml` 제출

## Phase 2. 베타 트래픽 측정 & 검색엔진 확장
- [ ] **Naver Search Advisor** 사이트 등록 및 `/ko/` 색인 요청
- [ ] 베타 오픈 홍보(준비 완료 후 수동 게시): Product Hunt, Show HN, Reddit, GeekNews, Disquiet
- [ ] 유입·사용 패턴 및 GitHub Issues 피드백 분석

## Phase 3. 수익 모델 확정 및 전환 (광고 vs. 유료 Pro)
- [ ] **광고 모델 전환 시**: 커스텀 도메인(`CNAME`) 연결 후 Google AdSense / 카카오 애드핏(또는 `*.github.io` 호환 EthicalAds) 연동, CMP 동의 배너 및 `privacy.html`/CSP 갱신
- [ ] **유료 Pro 재개 시**: `billingPaused: false` 전환, Polar.sh MoR 실결제 1건 E2E 검증, 전자상거래·사업자등록·통신판매업 신고 여부 확정

## Phase 4. v1.1+ 제품 고도화
- [ ] **OCR 기반 스캔 PDF 자동 탐지(로컬 Tesseract.js/WASM)** 옵션
- [ ] **커스텀 정규식 프리셋 저장/공유**(법무·HR·의료·개발 로그 프리셋)
- [ ] **프로그래매틱 SEO 랜딩 확장** (`/redact-ssn-pdf/`, `/redact-korean-rrn-pdf/`, `/remove-pdf-metadata-mac/`)
- [ ] **다국어 확장** (일본어 `/ja/` 등)
