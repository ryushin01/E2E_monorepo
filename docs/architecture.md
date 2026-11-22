# 구조와 데이터 흐름

## 폴더

```
apps/
  hub/       첫 화면(/), 세 화면 축으로 들어가는 입구
  owner/     점주 모바일 앱(React Native). 웹 데모는 react-native-web + Vite(/owner/)
  picking/   피킹 태블릿 앱(/picking/)
  admin/     유통사 어드민 웹(/admin/)
libs/
  domain/    계산 순수 함수, zod 스키마, 기본 카탈로그
  data/      상태 스키마, 리듀서, 데모 시드, 저장소, React 훅, 선택자
  ui/        디자인 토큰, 웹 공통 컴포넌트(Emotion), 글꼴, 로고·파비콘·OG 이미지(brand/), 브랜드 플러그인
e2e/         Playwright(흐름·접근성·오프라인)
scripts/     사이트 조립(assemble-site.mjs: 앱 합치기·화면 경로별 index.html·404.html), GitHub Pages 흉내 로컬 서버(serve-site.mjs)
```

라이브러리는 빌드하지 않고 소스(`src/index.ts`)를 그대로 내보내며, 앱의 Vite가 함께 번들합니다. Nx는 각 패키지의 `package.json` 스크립트(`build`, `test`, `typecheck`, `lint:fsd`)를 작업으로 읽고 결과를 캐시합니다(`nx.json`).

## 앱 안의 층(FSD)

`app`(진입점·라우터·레이아웃) → `pages`(화면, 한 화면에서만 쓰는 UI 포함) → `widgets`(두 화면 이상에서 쓰는 큰 조각, 예: 어드민 `OrderTable`) → `shared`(설정·저장소 인스턴스·RN 공용 UI). 여러 앱이 함께 쓰는 엔티티 로직은 `libs`에 둡니다.

## 주소

- 사이트 하위 경로 `VITE_SITE_BASE`(기본 `/E2E_monorepo/`) 아래에 첫 화면, `owner/`, `picking/`, `admin/`이 있습니다. 각 앱의 Vite `base`와 라우터 `basepath`가 이 값에서 나옵니다(`appBase()`).
- 화면 경로: 점주 `/`·`/stock`·`/orders`, 피킹 `/`·`/order?id=`, 어드민 `/`·`/orders?status=`·`/order?id=`·`/inventory`·`/settlements`. 검색 값은 zod로 검증합니다.

## 데이터 흐름

1. 화면은 `useAppState()`로 전체 상태를 구독하고, 파생 값(발주 계획, 피킹 요약, 정산 초안)은 `libs/domain`의 순수 함수로 그때그때 계산합니다.
2. 바꿀 때는 `store.dispatch(action)`을 부릅니다. 저장소가 시각(`now`, `today`)을 붙여 순수 리듀서 `reduce`를 돌리고, 결과를 `localStorage`에 저장한 뒤 구독자에게 알립니다.
3. 규칙 위반(예: 단계 건너뛰기, 지난 날짜 발주)은 리듀서가 `DomainError`를 던지고, 저장소가 `{ ok: false, message }`로 바꿔 화면이 `role="alert"`로 보여 줍니다. 상태는 바뀌지 않습니다.
4. 같은 출처의 다른 탭이 저장하면 `storage` 이벤트로 다시 읽습니다. 그래서 점주·피킹·어드민을 한 사이트에 둡니다.
5. 저장된 값은 읽을 때마다 `appStateSchema`(zod)로 검증하고, 깨졌거나 버전이 다르면 처음 상태로 다시 만듭니다.

## 주요 액션

| 액션                                                       | 화면              | 하는 일                                                   |
| ---------------------------------------------------------- | ----------------- | --------------------------------------------------------- |
| `savePlan` / `placeOrder` / `cancelOrder`                  | 점주              | 판매 예정 저장, 발주(번호 `PO-MMDD-NNN`), 접수 단계 취소  |
| `startPicking` / `recordPick` / `completePicking` / `ship` | 피킹              | FEFO 피킹 목록 만들기, 담은 팩 기록, 창고 재고 차감, 출고 |
| `receive` / `discardStock`                                 | 점주(어드민 대리) | 납품 검수로 매장 재고에 넣기, 만료 재고 폐기              |
| `issueSettlement` / `markPaid` / `receiveWarehouseLot`     | 어드민            | 정산서 발행(`ST-…`), 입금 확인, 창고 입고(`WL-…`)         |
| `replace`                                                  | 공통              | 상태 통째로 바꾸기(초기화)                                |

## 데모 시드

`createDemoState(today)`는 창고·매장 재고를 오늘 기준 날짜로 만들고, 실제 리듀서로 발주를 넣고 피킹·출고·납품·정산을 차례로 돌려서 모든 단계(접수·피킹 중·출고·납품 완료 2건·정산 완료)가 고루 있게 만듭니다. 두부 창고 재고는 일부러 모자라게 두어 결품을 보여 줍니다.

## 점주 앱(React Native)

- 화면은 `react-native`의 `View`·`Text`·`TextInput`·`ScrollView`·`Pressable`로 씁니다. 웹 데모는 Vite 별칭으로 `react-native-web`을 씁니다.
- 웹에서 HTML 규칙에 어긋나거나 네이티브 모듈을 끌어오는 부분은 플랫폼 파일로 나눕니다: `shared/ui/button.web.tsx`(실제 `<button>`), `shared/ui/brand.web.tsx`(DOM `<img srcset>` 로고, `lucide-react`).
- 네이티브 진입점은 `index.native.tsx`(메모리 저장소, 메모리 라우터 기록)입니다. Metro 설정과 기기 빌드는 v1.0.0 범위 밖이며 검증하지 않았습니다. 네이티브 로고는 `Image`로 `logo-640.png`를 읽습니다(Metro에서는 이미지 가져오기 방식 확인 필요).
