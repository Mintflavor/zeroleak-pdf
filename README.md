# ZeroLeak PDF

100% 브라우저 로컬(WASM + Canvas)에서 동작하는 **무업로드 PDF 개인정보 픽셀 소각(Redaction) · 메타데이터 제거** 마이크로 SaaS입니다.

- **서버 업로드 0 Bytes**: 문서 파싱·PII 탐지·픽셀 래스터화·재빌드·무결성 재검증이 모두 사용자 브라우저 RAM에서만 실행됩니다.
- **고정 유지비 $0 아키텍처**: 정적 파일(GitHub Pages / Cloudflare Pages) 배포 구성. 공개 베타 기간 중 무료 3페이지·150 DPI 플랜이 즉시 동작하며 유료 결제는 출시 준비 중(`billingPaused: true`)입니다.
- **한·영 PII 자동 탐지**: 주민등록번호·사업자등록번호·한국 전화번호·미국 SSN·신용카드(Luhn)·IBAN·IPv4·API 키·이메일·사용자 정의 규칙.
- **오프라인 PWA & 엄격한 CSP**: 스튜디오 경로(`/studio/`, `/ko/`, `/metadata-stripper/`)는 `<meta>` CSP `connect-src 'self'`로 외부 통신을 차단하며, 선택적 GA4 분석은 `/` 랜딩 페이지에만 격리됩니다.

---

## 주요 라우트 구조 (Vite Multi-Page Split)

| 경로 | 파일 | 설명 |
|---|---|---|
| `/` | `index.html` | 영문 정적 마케팅 랜딩 페이지 (`public/assets/*` 디자인 시스템 사용, React 미포함) |
| `/studio/` | `studio/index.html` | 영문 PDF 마스킹 워크스페이스 SPA (외부 폰트/트래커 호출 0건) |
| `/ko/` | `ko/index.html` | 한국어 PDF 마스킹 워크스페이스 SPA |
| `/metadata-stripper/` | `metadata-stripper/index.html` | 메타데이터·XMP 제거 전용 진입점 |
| `/privacy-proof/` | `privacy-proof/index.html` | 무업로드·CSP 아키텍처 기술 검증 안내 페이지 |
| `/privacy.html` | `privacy.html` | 개인정보 처리방침 (영문 + 한국어 요약) |
| `/terms.html` | `terms.html` | 이용약관 · 환불 · Polar MoR · Lifetime 범위 고지 (영문 + 한국어 요약) |
| `/licenses.html` | `licenses.html` | 번들 오픈소스·WASM·폰트 라이선스 고지 |

---

## 기술 스택

- **Frontend / Build**: Vite 6, React 19, TypeScript 5.8, Tailwind CSS 4
- **PDF Engine**: `pdfjs-dist` (WASM/CMaps/Standard Fonts 로컬 복사), `pdf-lib`, `jszip`
- **Monetization (MoR)**: Polar.sh Hosted Checkout Links + Client License Keys API (`src/lib/license.ts`, `src/config/monetization.ts`)
- **Testing & QA**: Vitest (`tests/`), Chrome DevTools Protocol E2E (`scripts/verify-browser.mjs`)
- **Hosting & CI/CD**: GitHub Pages (`actions/deploy-pages`, `.github/workflows/deploy-pages.yml`, `.nojekyll`, subpath `VITE_BASE_PATH` + `<meta>` CSP), Cloudflare Pages (`wrangler.toml`, `public/_headers`), Vercel (`vercel.json`)

---

## 빠른 시작

### 요구 사항
- Node.js `>= 20` (권장: Node 24+)
- 브라우저 E2E 검증 시 로컬 Chrome 또는 Chromium (`CHROME_PATH`로 경로 지정 가능)

### 설치 및 실행

```bash
npm install
npm run dev
```

### 주요 스크립트

| 명령어 | 설명 |
|---|---|
| `npm run dev` | PDF.js 정적 에셋 복사 후 Vite 개발 서버 실행 |
| `npm run typecheck` | TypeScript 타입 체크 (`tsc -b --noEmit`) |
| `npm test` | Vitest 단위 테스트 실행 (PII 탐지·텍스트 매핑·샘플·라이선스 파서) |
| `npm run build` | 타입 체크 및 멀티페이지 프로덕션 빌드 (`dist/` 생성, 앱 번들은 `dist/_app/`) |
| `npm run preview` | 빌드 결과 로컬 프리뷰 (`http://localhost:4173`) |
| `npm run verify:browser` | Headless Chrome CDP E2E 검증 (랜딩·4p 샘플 탐지·소각 후 0자 확인·모바일 `/ko/`·외부 요청 0건) |
| `npm run check:launch` | 오픈 전 필수 점검 리포트 (`[REPLACE BEFORE LAUNCH]`, 도메인 일치, Polar 설정, `dist/` 라우트 확인; `--strict` 시 미충족 항목 있으면 exit 1) |
| `npm run package` | `dist/*`를 `launch-kit/deploy-ready-zeroleak-pdf.zip`으로 패키징 |
| `npm run release:prepare` | `typecheck` → `test` → `build` → `package` → `check:launch` 일괄 실행 |

---

## 디렉터리 구조

```text
MoneyMoneyMoney/ (zeroleak-pdf)
├── index.html                  # 정적 마케팅 랜딩 페이지
├── privacy.html / terms.html / licenses.html
├── studio/                     # /studio/ SPA 진입점
├── ko/                         # /ko/ 한국어 SPA 진입점
├── metadata-stripper/          # /metadata-stripper/ 진입점
├── privacy-proof/              # /privacy-proof/ 보안 검증 페이지
├── public/
│   ├── assets/                 # 랜딩 디자인 키트 에셋 (임의 수정 금지)
│   ├── pdfjs/                  # prebuild 시 자동 복사 (gitignored)
│   ├── _headers / _redirects   # Cloudflare Pages CSP 및 라우팅 헤더
│   ├── robots.txt / sitemap.xml / sw.js / manifest.webmanifest
├── src/
│   ├── App.tsx                 # 메인 스튜디오 앱
│   ├── components/             # Header, LandingHero, RedactionWorkspace, PricingModal, VerificationModal 등
│   │   └── workspace/          # WorkspaceLeftSidebar, WorkspaceStage, WorkspaceRightSidebar
│   ├── config/monetization.ts  # Polar.sh 결제 링크·Org/Benefit ID·플랜 제한 설정
│   ├── i18n/translations.ts    # 영문/한국어 번역 번들
│   ├── lib/                    # pdfEngine, piiDetector, textMapper, pdfRedactor, redactionHistory, routes, license, samplePdf
│   └── types/redaction.ts
├── scripts/
│   ├── copy-pdfjs-assets.mjs   # pdfjs-dist WASM/CMap 복사
│   ├── verify-browser.mjs      # CDP 기반 브라우저 E2E 검증
│   ├── check-launch-ready.mjs  # 오픈 전 필수 체크리스트 자동 검사
│   └── package-release.mjs     # 배포용 ZIP 패키징
├── tests/                      # Vitest 단위 테스트
├── launch-kit/                 # 배포 가이드, 법률·세무 체크리스트, 한·영 홍보 문구, 배포 ZIP
├── wrangler.toml               # Cloudflare Pages 설정
├── vercel.json                 # Vercel 헤더 설정
├── ROADMAP.md                  # 출시 및 고도화 로드맵
└── CHANGELOG.md                # 버전 이력
```

---

## 오픈 전 필수 문서

- **배포·결제·SEO 실행 가이드**: [launch-kit/LAUNCH_PLAYBOOK_KR.md](./launch-kit/LAUNCH_PLAYBOOK_KR.md)
- **한국 운영자 법률·세무·MoR 체크리스트**: [launch-kit/LEGAL_COMPLIANCE_CHECKLIST_KR.md](./launch-kit/LEGAL_COMPLIANCE_CHECKLIST_KR.md)
- **영문/한국어 초기 홍보 초안**: [launch-kit/marketing-copy-en.md](./launch-kit/marketing-copy-en.md), [launch-kit/marketing-copy-ko.md](./launch-kit/marketing-copy-ko.md)
- **다음 작업 로드맵**: [ROADMAP.md](./ROADMAP.md)
