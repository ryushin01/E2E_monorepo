# Zero 연결 모드 (선택)

공개 GitHub Pages 데모는 서버 없이 브라우저 저장소로 동작하며, 이 모드는 **켜지지 않습니다**. Zero(Rocicorp)는 상시 서버(zero-cache)와 Postgres가 필요해 로컬 Docker에서만 켜는 선택 기능입니다.

## 확인한 사실(zero.rocicorp.dev, `@rocicorp/zero` 1.12.0)

Apache-2.0, 1.0 정식 2026-03. zero-cache(Docker 이미지)와 `wal_level=logical`인 Postgres 필요. SSR 미지원. 오프라인은 읽기만 되고 쓰기는 거부됨. React 통합 제공, 서버리스 배포는 공식 언급 없음. PGlite는 공식 지원이 확인되지 않아 쓰지 않고 Docker Postgres를 씁니다.

## 켜는 방법

Docker(Colima 등)가 실행 중이어야 합니다. `docker compose` 대신 `docker-compose`만 있으면 `sync:up`의 명령을 바꿔 실행하세요.

```
pnpm sync:up          # Postgres(5433) + zero-cache(4848)
pnpm sync:api         # 질의·변경 API(4849), 다른 터미널
VITE_SYNC=zero pnpm dev      # 또는 VITE_SYNC=zero pnpm build && pnpm preview
pnpm sync:verify      # 두 브라우저 컨텍스트로 발주 동기화 검증(CI에는 없음)
pnpm sync:down        # 정리(데이터 삭제)
```

`docker-compose.zero.yml`의 접속 정보(`e2e` / `e2e-demo`, 관리자 `e2e-demo-admin`)는 로컬 컨테이너 전용 데모 값이며 **운영 비밀값이 아닙니다**. zero-cache 주소는 `VITE_ZERO_SERVER`(기본 `http://localhost:4848`).

## 구조

- `libs/data` `createSwitchableStore`: 앱이 쓰는 `AppStore` 인터페이스는 그대로 두고 안쪽 구현만 바꿈. 3초 안에 연결되면 Zero 어댑터, 아니면 기본 저장소로 남고 `role="status"`로 안내.
- `libs/sync-zero`: 스키마(`orders` 테이블, 주문 전체는 `payload` jsonb), mutator(`orders.put`, zod 검증, 클라이언트에서 먼저 실행하고 API가 Postgres 트랜잭션으로 다시 실행), 질의(`orders.all`), 어댑터, API 서버.
- 앱(점주·피킹·어드민)은 `import.meta.env.VITE_SYNC === "zero"`일 때만 `import("@e2e/sync-zero")`합니다. 꺼져 있으면 분기가 빌드에서 지워져 Zero 코드가 번들에 없고(기본 빌드에서 `rocicorp` 문자열 0건 확인), 앱별 JS 증가는 약 0.9 kB입니다.

## 기본 모드와의 차이와 한계

- 1단계에서 동기화되는 것은 **발주(주문)와 그 상태 변경**뿐입니다. 창고·매장 재고, 정산, 판매 예정은 각 브라우저에 남고(기기마다 다름), 연결 모드에서는 정산 목록이 비어 보입니다.
- 번호(`PO-MMDD-NNN`)는 동기화된 주문 수로 매겨 두 기기가 동시에 발주하면 겹칠 수 있습니다.
- 서버가 없으면 기본 모드로 돌아갑니다. 연결 뒤 끊기면 읽기만 되고 쓰기는 Zero가 거부합니다(오프라인 쓰기 미지원). 이 끊김 안내와 버튼 비활성화는 아직 없습니다.
- 사용자·권한 없음(데모 사용자 한 명). 두 번째 실행에서 시드 주문은 DB에 없고 빈 상태에서 시작합니다.
- Pages 배포본에서는 켜지지 않습니다(서버 필요).

## 다음 단계 계획(예상 작업량)

| 단계 | 내용                                                                                                  | 예상  |
| ---- | ----------------------------------------------------------------------------------------------------- | ----- |
| 2-a  | 출고·납품 검수·재고(유통기한)·정산을 테이블로 나누고 mutator를 서버 트랜잭션으로(재고 차감·정산 계산) | 2~3일 |
| 2-b  | 권한: 점주는 자기 매장만, 피커는 접수 건만, 유통사는 전체(질의·mutator의 context)                     | 1일   |
| 2-c  | 연결 끊김 안내·쓰기 버튼 비활성화, 시드 주문 투입, 번호 발급을 서버로                                 | 1일   |
| 3    | Zero 모드 E2E 확대, 접근성 점검                                                                       | 1일   |
