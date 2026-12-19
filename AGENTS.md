# ZeroLeak PDF — Workspace Agent Guide

이 저장소에서 작업하는 AI 에이전트(Antigravity 포함)는 아래 아키텍처 불변 규칙과 출시 경계를 준수합니다.

## 1. 아키텍처 불변 규칙

1. **정적 랜딩(`/`) vs SPA(`/studio/`, `/ko/`, `/metadata-stripper/`) 분리 유지**
   - `index.html`은 `public/assets/*` 디자인 시스템을 사용하는 정적 페이지이며 React 앱을 직접 번들하지 않는다.
   - `vite.config.ts`의 `build.assetsDir: '_app'`을 유지해 Vite 앱 청크(`dist/_app/*`)와 디자인 에셋(`dist/assets/*`)이 충돌하지 않게 한다.
   - `public/assets/` 내부 디자인 키트 파일은 임의로 수정하지 않는다(`design-taste-frontend` Finish Gate에서 `kit-edited` 차단 대상).
2. **스튜디오 경로 외부 통신 0건 원칙**
   - `/studio/`, `/ko/`, `/metadata-stripper/`는 외부 폰트·애널리틱스·문서 업로드 요청을 절대 발생시키지 않는다.
   - HTTP CSP(`public/_headers`, `vercel.json`)의 `connect-src`는 `'self' https://api.polar.sh`만 허용한다.
3. **법적·보안 표현 준수**
   - "100% 보장", "법적 컴플라이언스 인증서", 경쟁사 상표명 비방 표현을 쓰지 않는다.
   - 검증 결과는 항상 "로컬 기술 검증 리포트 / 육안 최종 확인 필요" 기준으로 표기한다.
4. **오픈소스·법률 라우트 동기화**
   - 새 HTML 진입점을 추가할 경우 `vite.config.ts`, `public/sw.js`, `public/sitemap.xml`을 함께 갱신한다.

## 2. 표준 검증 파이프라인

코드·문서 수정 후 완료 보고 전 아래 명령을 실행해 최신 결과를 확인한다:

```bash
npm run typecheck
npm test
npm run build
npm run verify:browser
npm run check:launch
```

배포 ZIP 갱신이 필요하면 `npm run package` 또는 `npm run release:prepare`를 사용한다.

### 코드베이스 인덱스 및 아키텍처 경계 메모
- 본 Git 저장소는 `codebase-memory-mcp`(`index_repository`, `get_architecture`, `manage_adr`)로 구조·의존성·ADR을 추적한다.
- `src/lib/pdfRedactor.ts`의 `verifyRedactedPdf` 내부 `await import('./pdfEngine')` 지연 임포트는 Node Vitest 환경(`vitest.config.ts`)에서 `pdfjs-dist` 브라우저 워커(`?url`) 초기화를 격리하기 위한 의도적 경계이므로 정적 임포트로 변경하지 않는다.

## 3. 자동화 금지 경계 (사용자 직접 승인·수행 필수)

- `privacy.html` / `terms.html`의 `[REPLACE BEFORE LAUNCH]` 운영자 실명·사업자번호·이메일을 임의의 개인정보로 치환하지 않는다(사용자가 명시적으로 값을 제공한 경우에만 반영).
- Cloudflare Pages / Vercel 실제 프로덕션 배포 버튼 클릭, DNS 레코드 변경, Product Hunt / 커뮤니티 공개 게시, 실결제 테스트, Polar 정산/KYC 제출은 사용자 승인 없이 실행하지 않는다.
