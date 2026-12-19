# ZeroLeak PDF 수익화 및 배포 실행 가이드 (10분 완성)

이 문서는 이미 빌드·검증이 완료된 **ZeroLeak PDF**를 비용 $0으로 인터넷에 공개하고, 결제·정산 계좌를 연결해 지속적인 수익을 만들기 위한 최종 인수인계 가이드입니다.

---

## 0단계. 오픈 전 필수 법적 · 세무 확인 (`LEGAL_COMPLIANCE_CHECKLIST_KR.md`)
실제 유료 결제 및 한국어/글로벌 공개 전 같은 폴더의 [LEGAL_COMPLIANCE_CHECKLIST_KR.md](./LEGAL_COMPLIANCE_CHECKLIST_KR.md)를 확인하세요:
- `privacy.html` / `terms.html` 내 `[REPLACE BEFORE LAUNCH: ...]` 운영자 성명·상호·고객지원 이메일·사업자/통신판매업 번호 반영 후 재빌드
- 지속·반복 수익화 단계 전환 시 사업자등록·통신판매업 신고 및 부가세·종합소득세 신고 의무 확인

---

## 1단계. 무료 호스팅 배포 (Cloudflare Pages — 월 $0)

1. [Cloudflare Dashboard](https://dash.cloudflare.com/) 로그인 후 좌측 **Workers & Pages** → **Create** → **Pages** → **Upload assets** 선택
2. 프로젝트 이름 입력(예: `zeroleakpdf` → `https://zeroleakpdf.pages.dev` 자동 발급)
3. 같은 폴더의 `deploy-ready-zeroleak-pdf.zip` 파일을 그대로 드래그 업로드 (또는 `dist/` 폴더 업로드)
4. **Deploy site** 클릭 즉시 완료 (`_headers` CSP 보안 헤더 및 `/ko/`, `/metadata-stripper/`, `/privacy-proof/` 경로 자동 반영)
   - *선택*: 도메인을 구매(Cloudflare Registrar 기준 연 ~$10)했다면 **Custom domains**에서 연결

---

## 2단계. 결제·라이선스 키 연동 (Polar.sh MoR 기본 / Lemon Squeezy·Gumroad 지원)

백엔드 서버나 DB 없이 **클라이언트 라이선스 API**가 이미 코드(`src/lib/license.ts`)에 구현되어 있습니다.

### A. Polar.sh 기준 (기본 설정 · 글로벌 MoR)
1. [Polar.sh](https://polar.sh/) 대시보드 로그인 → **Settings → Identifiers**에서 **Organization ID** 복사
2. **Benefits** → **License Keys** 혜택 생성 (예: `ZeroLeak Pro Lifetime`, `ZeroLeak Pro Monthly` — 필요 시 활성화 기기 제한 및 사용자 셀프 비활성화 허용) 및 각 `benefit_id` 복사
3. **Products** → 상품 2개 생성 후 각 **License Keys** 혜택 연결:
   - **Pro Lifetime**: `$19` 일회성 결제
   - **Pro Monthly**: `$9/월` 구독 결제
4. **Checkout Links** → 두 상품의 결제 링크(Checkout Link URL) 생성 및 복사

### B. 설정 반영 및 재빌드
1. `src/config/monetization.ts` 파일을 열어 아래 값만 채워 넣습니다:
   - `provider`: `'polar'` (기본값)
   - `siteUrl`: 실제 배포 URL (예: `'https://zeroleakpdf.pages.dev'`)
   - `checkoutUrlLifetime`: `$19` Polar Checkout Link URL
   - `checkoutUrlMonthly`: `$9/월` Polar Checkout Link URL
   - `polarOrganizationId`: Polar Organization UUID
   - `polarBenefitIdLifetime`: Lifetime License Key `benefit_id`
   - `polarBenefitIdMonthly`: Monthly License Key `benefit_id`
2. PowerShell에서 재빌드 및 ZIP 갱신:
   ```powershell
   $env:PATH = "C:\Program Files\nodejs;$env:PATH"
   Set-Location "C:\Users\Administrator\Documents\MoneyMoneyMoney"
   npm run release:prepare
   ```
3. 새로 생성된 `deploy-ready-zeroleak-pdf.zip`을 Cloudflare Pages에 재업로드하면 즉시 결제가 동작합니다.

*(참고: Lemon Squeezy 또는 Gumroad로 전환하려면 `provider`를 `'lemonsqueezy'` 또는 `'gumroad'`로 변경하세요.)*

---

## 3단계. 검색엔진 유입(SEO) 등록

1. 배포 도메인이 `zeroleakpdf.pages.dev`와 다르다면 `public/sitemap.xml`, `public/robots.txt`, `index.html`, `ko/index.html`, `metadata-stripper/index.html`, `privacy-proof/index.html`의 `https://zeroleakpdf.pages.dev`를 본인 도메인으로 치환 후 재빌드합니다.
2. **Google Search Console**: 속성 추가 후 `https://<도메인>/sitemap.xml` 제출
3. **Naver Search Advisor (한국어 유입 핵심)**: 사이트 등록 후 `https://<도메인>/sitemap.xml` 및 `/ko/` 색인 요청

---

## 4단계. (선택) Google AdSense 광고 수익 추가

무료 사용자 트래픽에서도 광고 수익을 얻으려면:
1. Google AdSense 승인 후 `src/config/monetization.ts`의 `adsenseClientId`, `adsenseSlotFooter` 입력
2. `public/_headers`(및 `vercel.json`)의 `Content-Security-Policy`에 Google AdSense 스크립트·프레임 도메인(`https://pagead2.googlesyndication.com`, `https://googleads.g.doubleclick.net`)을 추가 허용한 뒤 재빌드
3. `AdSlot` 컴포넌트가 자동으로 활성화됩니다(설정 전에는 완전히 숨겨져 0바이트 보안 유지).
4. **법적 주의(AdSense 도입 시)**: Google AdSense를 활성화하면 광고 쿠키·제3자 추적 식별자가 추가되므로 `privacy.html`의 무트래커 문구를 삭제하고 광고 개인정보 처리 고지 및 EU/한국 동의 배너(CMP)를 반드시 추가해야 합니다.

---

## 5단계. 초기 무료 트래픽 배포 체크리스트
- 같은 폴더의 `marketing-copy-en.md`로 **Product Hunt, Show HN, Reddit (`r/privacy`, `r/selfhosted`, `r/SideProject`)** 포스팅
- `marketing-copy-ko.md`로 **GeekNews(뉴스), Disquiet, 개발/보안 블로그** 포스팅
