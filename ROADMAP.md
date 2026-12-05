# 로드맵

현재 버전은 루트 `package.json`의 `version`과 `CHANGELOG.md`를 따릅니다. 아래는 이 저장소의 문서에서 확인한 방향입니다.

## 완료한 것

- 점주 모바일 앱(React Native + react-native-web), 피킹 태블릿 앱, 유통사 어드민 웹, 첫 화면(허브)
- 레시피 필요량·FEFO 할당·발주 계획·피킹·납품 검수·정산 계산(`libs/domain`)과 단위 테스트
- 브라우저 저장소 기반 데모와 오프라인 동작, Zero 연결 선택 모드(로컬 Docker)
- Cloudflare Pages 배포, 번들 예산·Lighthouse·시각 회귀·접근성(axe) 검사

## 예정·후보

- 점주 앱의 네이티브 빌드: 진입점 `apps/owner/index.native.tsx`는 있으나 Metro 설정과 기기 빌드는 아직 없습니다.
- Zero 연결 모드의 다음 단계(`docs/sync-zero.md`의 "다음 단계").

## 하지 않는 것

- 백엔드·서버리스 함수 추가는 먼저 보고하고 결정을 받습니다(기본 모드는 백엔드가 없는 데모).
