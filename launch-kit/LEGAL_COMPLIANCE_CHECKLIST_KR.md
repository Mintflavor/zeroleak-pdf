# ZeroLeak PDF 오픈 전 법적 · 세무 · MoR 컴플라이언스 체크리스트

> **안내:** 이 문서는 한국 거주 개인·1인 개발자가 해외 MoR(Merchant of Record: Polar.sh) 연동 디지털 SaaS/웹툴로 수익화할 때 점검해야 할 실무 항목을 정리한 일반 참고 자료이며, 개별 사안에 대한 법률·세무 자문이 아닙니다. 실제 사업 개시·세금 신고 전 세무사 또는 변호사 확인을 권장합니다.

---

## 1. 오픈(공개 배포) 전 코드·문서 필수 치환 항목

배포용 ZIP을 다시 빌드하기 전 아래 플레이스홀더와 도메인을 실제 정보로 교체하세요.

1. **운영자 실명/상호 및 고객지원 이메일 입력 (`[REPLACE BEFORE LAUNCH]`)**
   - `/privacy.html` 5번 항목: `[REPLACE BEFORE LAUNCH: Operator Name / support@your-domain.example]`
   - `/terms.html` 7번 항목: `[REPLACE BEFORE LAUNCH: Legal/Business Name, Business Registration & E-Commerce Filing No. if applicable, Contact Email: support@your-domain.example]`
   - 실제 회신 가능한 고객지원 이메일(예: `support@yourdomain.com`)을 기재해야 Polar 분쟁/환불 대응 및 전자상거래법상 신원 표시 요건을 충족합니다.
2. **최종 도메인 반영**
   - 커스텀 도메인 연결 시 `src/config/monetization.ts` (`siteUrl`), `public/sitemap.xml`, `ko/index.html`, `privacy-proof/index.html`, `metadata-stripper/index.html`의 `https://zeroleakpdf.pages.dev`를 실제 도메인으로 교체하고 `index.html`에도 `<link rel="canonical">`을 추가합니다.
3. **AdSense 비활성 유지 확인**
   - `src/config/monetization.ts`의 `adsenseClientId`가 빈 문자열(`''`)인 상태에서는 광고 스크립트가 로드되지 않으며 CSP도 차단합니다. 추후 광고를 켜면 `privacy.html` 수정 및 동의 배너(CMP) 추가가 선행되어야 합니다.

---

## 2. 사업자등록 및 통신판매업 신고 (대한민국 기준)

| 구분 | 기준 및 실무 검토 사항 |
|---|---|
| **사업자등록** (`부가가치세법 제8조`) | 일시적·실험적 소액 테스트가 아니라 웹서비스를 통해 **계속적·반복적으로 수익을 창출**할 목적이라면 사업 개시일로부터 20일 이내 관할 세무서(홈택스)에 사업자등록을 하는 것이 원칙입니다. 검토 업종 예시: 응용소프트웨어 개발 및 공급업(`722000`) 또는 전자상거래 소매업(`525101`, 겸업 가능). |
| **통신판매업 신고** (`전자상거래법 제12조`) | Polar.sh가 법적 판매자(MoR)로 결제를 처리하지만, `/ko/` 한국어 페이지와 원화 참고 가격(`약 ₩26,000` / `약 ₩12,000`)을 통해 국내 소비자에게 직·간접 유료 전환을 유도하는 구조이므로 분쟁 예방을 위해 사업자등록 후 **정부24/시·군·구청 통신판매업 신고** 진행을 권장합니다(간이과세자 등 직전연도 거래 규모에 따른 면제 요건 해당 여부는 관할 지자체 확인). |
| **전자상거래 표시 의무** | `terms.html`에 사업자 상호(성명), 사업자등록번호, 통신판매업 신고번호, 고객지원 이메일·연락처, 14일 환불 및 청약철회 안내를 반영합니다. |

---

## 3. 세금 신고 의무 (글로벌 Tax vs. 국내 신고)

Polar.sh를 MoR로 쓰더라도 **한국 국세청 신고 의무가 사라지지 않습니다.**

1. **해외 부가가치세·판매세(VAT/GST/US Sales Tax):**
   - Polar Software, Inc.가 법적 판매자(MoR)로서 미국 주별 판매세·EU VAT·영국/기타 국가 세금을 계산·징수·납부합니다. 운영자가 미국이나 EU에 개별 부가세 등록을 할 필요가 없습니다.
2. **한국 부가가치세 (일반과세자 기준):**
   - **해외 구매자 매출분:** 외화 획득(국외 용역/재화 공급) 수출 영세율(0%) 적용 대상 여부를 검토하고, Polar 월별 정산 명세서(Payout Statement)·인보이스·은행 **외화입금증명서**를 반드시 보관하세요.
   - **국내 구매자 매출분:** 국내 거주자 결제분이 분리·집계되는 경우 일반 과세(10%) 신고가 필요할 수 있으므로 Polar 국가별 매출 리포트를 세무사에게 제출해 구분 신고합니다.
3. **종합소득세 (매년 5월):**
   - Polar 정산금은 한국 3.3% 원천징수가 잡히지 않습니다. 수수료를 공제한 순입금액이 아니라 **총매출·플랫폼 수수료·경비**를 기준으로 입금일(또는 수입귀속일) 기준환율을 적용해 매년 5월 종합소득세 확정신고에 반영해야 합니다.

---

## 4. Polar.sh MoR 운영 · 환불 · 차지백 관리 리스크

- **차지백(분쟁) 비율 임계치 주의:** 카드 네트워크·Polar 정책상 분쟁율(chargeback rate)이 **0.7% 이상**으로 상승하면 지급 유보, 최대 120일 정산 보류, 추가 분쟁 수수료(건당 약 $15 수준), 계정 정지 대상이 될 수 있습니다.
- **조기 환불 우선 원칙:** 고객 환불 요청 시 거절해 카드사 차지백으로 번지기보다 `14일 환불` 및 Polar Customer Portal 셀프 취소 경로를 열어 두는 편이 안전합니다(환불 시 기존 결제 수수료는 반환되지 않으며, **월 구독 환불 시에는 구독 해지(Cancel/Revoke)까지 함께 확인**해야 다음 달 재결제를 막습니다).
- **자동 갱신 · 평생권(`Lifetime`) 범위 명시:** `terms.html`과 결제 직전 모달(`PricingModal.tsx`)에 USD 청구, 세금 별도 합산, 월 구독 자동 갱신·상시 해지, 14일 환불, `"Lifetime"`이 `ZeroLeak PDF v1.x` 서비스 유지 기간 기준임을 명시해 과장·허위 표시 분쟁을 예방합니다.

---

## 5. 제품 특화 법적 리스크 관리 (개인정보·보안·OSS)

1. **보안/컴플라이언스 과장 금지 (`표시광고법` · `FTC` 준수):**
   - *"100% 보장"*, *"법적 컴플라이언스 인증서"* 표현 대신 `"로컬 기술 검증 리포트"`, `"복사 가능한 텍스트 0자 확인"`, `"육안 최종 확인 필요"`를 명시했습니다.
2. **구글 폰트(Google Fonts) 및 CSP 일치:**
   - `/studio/`, `/ko/`, `/metadata-stripper/`는 외부 폰트·트래커를 전혀 호출하지 않으며, `/`, `/privacy.html`, `/terms.html`, `/licenses.html`만 Google Fonts를 로드함을 `privacy.html`에 분리 고지했습니다.
   - HTTP CSP `connect-src`를 실제로 쓰는 `'self' https://api.polar.sh`로 축소했습니다(`_headers`, `vercel.json`).
3. **경쟁사 상표 비방 제거:**
   - 한국어 마케팅 카피에서 특정 경쟁사명(`Adobe ...`) 언급을 일반 표현(`일반 PDF 뷰어의 기본 주석·도형 도구`)으로 수정했습니다.
4. **오픈소스 라이선스 고지 (`licenses.html`):**
   - 번들 라이브러리(`pdfjs-dist` Apache-2.0 및 `/pdfjs/` 폰트·WASM 고지, `pdf-lib` MIT, `jszip` MIT 선택, `React` MIT, `Lucide` ISC, `Tailwind` MIT)와 폰트(OFL 1.1) 고지를 사이트 내 `/licenses.html`로 연결했습니다.
