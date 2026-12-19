# ZeroLeak PDF — Workspace Agent Guide

이 저장소에서 작업하는 AI 에이전트(Antigravity 포함)는 아래 아키텍처 불변 규칙과 출시 경계를 준수합니다.

## 1. 아키텍처 불변 규칙

1. **정적 랜딩(`/`) vs SPA(`/studio/`, `/ko/`, `/metadata-stripper/`) 분리 유지**
   - `index.html`은 `public/assets/*` 디자인 시스템을 사용하는 정적 페이지이며 React 앱을 직접 번들하지 않는다.
   - `vite.config.ts`의 `build.assetsDir: '_app'`을 유지해 Vite 앱 청크(`dist/_app/*`)와 디자인 에셋(`dist/assets/*`)이 충돌하지 않게 한다.
   - `public/assets/` 내부 디자인 키트 파일은 임의로 수정하지 않는다(`design-taste-frontend` Finish Gate에서 `kit-edited` 차단 대상).
2. **스튜디오 경로 외부 통신 0건 원칙**
   - `/studio/`, `/ko/`, `/metadata-stripper/`는 외부 폰트·애널리틱스·문서 업로드 요청을 절대 발생시키지 않는다.
   - GitHub Pages 배포에서는 빌드 시 주입되는 `<meta http-equiv="Content-Security-Policy">`가 스튜디오 경로 `connect-src`를 `'self'`로 잠그고, GA4는 지정 시 `/` 랜딩 페이지에만 격리 주입된다(유료 결제 재개 시 `https://api.polar.sh` 허용).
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

## 3. 자동화 경계 (사용자 직접 승인·수행 필수)

- 유료 결제를 재활성화(`billingPaused: false`)하거나 개인 실명·사업자번호·이메일로 운영자 표기를 변경할 때는 사용자 명시적 지시에 따라서만 반영한다.
- GitHub·Google 계정 로그인/2FA/CAPTCHA 및 OAuth 승인은 `computer-use`와 `open_remote_browser` 수동 개입 절차를 통해 사용자가 직접 완료한다.
- Product Hunt / Show HN / 커뮤니티 공개 홍보 게시, 실결제 테스트, 유료 도메인 결제, Polar 정산/KYC 제출은 사용자 승인 없이 실행하지 않는다.
