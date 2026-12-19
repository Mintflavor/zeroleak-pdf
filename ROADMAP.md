# ZeroLeak PDF Roadmap

## Phase 1. 출시 직전 필수 마무리 (P0 — Blocker)
- [ ] **운영자 신원·고객지원 이메일 확정**: `privacy.html` 5번 항목, `terms.html` 7번 항목의 `[REPLACE BEFORE LAUNCH]` 플레이스홀더를 실제 운영자명/상호·지원 이메일(필요 시 사업자/통신판매업 번호)로 치환
- [ ] **도메인 결정 및 통일**: `https://zeroleakpdf.pages.dev`로 우선 출시할지, 커스텀 도메인(예: `zeroleakpdf.com`)을 연결할지 결정 후 `src/config/monetization.ts`, `public/sitemap.xml`, `public/robots.txt`, canonical 태그 일치
- [ ] **Polar.sh 정산·KYC 완료 확인**: Polar 대시보드에서 정산 계좌/Stripe Payout 연결 및 실제 체크아웃 페이지 정상 오픈 확인
- [ ] **엄격 검증 통과**: `npm run release:prepare` + `npm run check:launch -- --strict` 통과

## Phase 2. 프로덕션 배포 & 결제 실검증 (P1 — Launch)
- [ ] **GitHub 원격 저장소 생성 및 푸시** (선택: Cloudflare Pages Git 자동 배포 연동)
- [ ] **Cloudflare Pages 프로덕션 배포** (`launch-kit/deploy-ready-zeroleak-pdf.zip` 업로드 또는 Git 연동)
- [ ] **라이브 헤더·동작 검증**: 배포 URL에서 CSP(`connect-src`), `/studio/` 0바이트 네트워크, `/ko/` 모바일, `/privacy.html`, `/terms.html`, `/licenses.html` 응답 확인
- [ ] **실결제 1건 E2E 테스트 및 즉시 환불**: Polar 체크아웃 → 라이선스 키 발급 → `/studio/`에서 키 활성화(Pro 잠금 해제 확인) → Polar 대시보드 환불/구독 취소 확인

## Phase 3. 검색엔진 등록 & 초기 트래픽 확보 (P2 — Distribution)
- [ ] **Google Search Console** 속성 등록 및 `sitemap.xml` 제출
- [ ] **Naver Search Advisor** 사이트 등록 및 `/ko/` 색인 요청
- [ ] **영문 채널 런칭**: `launch-kit/marketing-copy-en.md` 기반 Product Hunt, Show HN, Reddit(`r/privacy`, `r/selfhosted`, `r/SideProject`) 게시
- [ ] **한국어 채널 런칭**: `launch-kit/marketing-copy-ko.md` 기반 GeekNews, Disquiet, 개발/보안 블로그 게시

## Phase 4. 사업자·세무·운영 체계화 (P2 — Compliance)
- [ ] 지속 수익 전환 시 **사업자등록**(응용소프트웨어 개발 및 공급업 `722000` / 전자상거래 소매업 `525101`) 및 **통신판매업 신고** 여부 확정
- [ ] Polar 월별 Payout Statement·외화입금증명서 보관 체계 마련 (부가세 영세율/국내분 구분 및 5월 종합소득세 신고 대비)
- [ ] 분쟁율 `< 0.7%` 유지를 위한 14일 환불·고객지원 응대 프로세스 운영

## Phase 5. v1.1+ 제품 고도화 (P3 — Growth)
- [ ] **OCR 기반 스캔 PDF 자동 탐지(로컬 Tesseract.js/WASM)** 옵션 (Pro 차별화 기능)
- [ ] **커스텀 정규식 프리셋 저장/공유**(예: 법무·HR·의료·개발 로그 프리셋)
- [ ] **프로그래매틱 SEO 랜딩 확장** (`/redact-ssn-pdf/`, `/redact-korean-rrn-pdf/`, `/remove-pdf-metadata-mac/` 등)
- [ ] **다국어 확장** (일본어 `/ja/` 등 개인정보 규제가 강한 시장 우선)
- [ ] **선택적 AdSense 도입 검토**: 트래픽 확보 후 도입 시 반드시 CMP 동의 배너 + `privacy.html` 개정 + CSP 도메인 허용 선행
