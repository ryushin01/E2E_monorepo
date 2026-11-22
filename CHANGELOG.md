# 버전 기록

이 문서는 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/) 형식을 따르고, 버전은 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

## 1.0.0 - 2026-11-22

### 추가

- 점주 모바일 앱(React Native, 웹 데모는 react-native-web): 메뉴별 판매 예정 개수 입력 → 레시피로 식자재 필요량 계산 → 영업일까지 유통기한이 남은 재고와 안전 재고 10%를 반영한 팩 단위 발주, 매장 재고(유통기한 순, 만료 폐기), 발주 내역과 납품 검수
- 피킹 태블릿 앱: 접수·피킹 중·출고 대기·출고됨 대기열, 먼저 만료되는 창고 묶음부터(FEFO) 창고 동선 순서로 만든 피킹 목록, 담기·덜 담기·결품 기록, 피킹 완료(창고 재고 차감)와 출고
- 유통사 어드민 웹: 단계별 흐름과 지표, 발주 목록(주소로 상태 거르기)·상세(접수 취소, 대신 납품 확인, 피킹 묶음, 진행 기록), 창고 재고와 입고 등록(검증·오류 연결), 매장별 정산서 발행(결품 제외, 과세 품목만 부가세 10%)과 입금 확인
- 첫 화면: 세 화면 축으로 들어가는 둘러보기 버튼, 다섯 단계 흐름, 지금 데이터
- 계산 순수 함수(`libs/domain`)와 상태 리듀서·시드·저장소(`libs/data`), 디자인 토큰·웹 공통 컴포넌트·로고·파비콘(`libs/ui`)
- 데모 모드(기본 켜짐, `VITE_DEMO=0`이면 끔): 오늘 기준 시드 데이터, 데모 안내와 데이터 초기화, 세 화면 축이 같은 브라우저 저장소를 함께 쓰고 다른 탭 변경을 바로 반영
- 오프라인 동작: 서버·외부 요청 없이 동작, 글꼴(OFL)·아이콘·로고를 번들에 포함
- 디자인: The Last Reviews(사용 허락)의 구도·타이포·인터랙션·색감을 세 화면 축에 맞춰 구현
- 품질: TypeScript strict, ESLint(jsx-a11y·react-hooks·`as` 금지), Steiger(FSD), Prettier, Vitest 단위·컴포넌트 테스트, Playwright E2E(전체 흐름, axe, 렌더링한 DOM html-validate, 키보드, 화면 폭별 넘침, CSP, 오프라인), 빌드 HTML html-validate, GitHub Actions CI
- 배포: Netlify 한 사이트(`/`, `/owner/`, `/picking/`, `/admin/`), 앱별 SPA 리디렉션, CSP 등 보안 헤더
