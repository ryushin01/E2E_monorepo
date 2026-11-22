# 디자인

[The Last Reviews](https://thelastreviews-amnistie.com/en/)의 구도·타이포·여백·인터랙션·색감을 사용 허락을 받아 따랐습니다. 그 사이트의 글꼴 파일(상용 Trade Gothic)과 사진은 쓰지 않고, 비슷한 OFL 글꼴로 대신했습니다.

## 레퍼런스에서 가져온 것

- 거의 검은 바탕(`#050608`)에 따뜻한 크림색 글자(`#ece6dc`), 가운데로 떨어지는 희미한 빛과 가장자리 비네트(이미지 없이 그라데이션)
- 첫 화면: 가운데 로고 → 두 줄 압축 대문자 큰 제목(약 132px, 줄 간격 0.86) → 세리프 이탤릭 부제 → 외곽선 대문자 버튼 나란히 → 아이콘이 붙은 작은 대문자 캡션 → 작은 보조 링크. 요소가 차례로 떠오름(1초, `cubic-bezier(0.22, 1, 0.36, 1)`)
- 아래 단: 680px 폭 왼쪽 정렬, 큰 압축 제목과 자간 넓은 작은 대문자 설명, 가는 구분선 목록(줄마다 큰 대문자 제목 + 작은 대문자 메타)
- 버튼: 1px 크림색 외곽선, 대문자, 자간 0.1em, 마우스를 올리면 0.3초에 걸쳐 채워짐(`cubic-bezier(0.2, 0, 0, 1)`)

## 토큰(`libs/ui/src/tokens.ts`, RN과 공용)

| 이름                     | 값                                | 쓰임                          | 대비(바탕 기준) |
| ------------------------ | --------------------------------- | ----------------------------- | --------------- |
| `bg`                     | `#050608`                         | 바탕                          | —               |
| `ink`                    | `#ece6dc`                         | 본문·제목                     | 16.9:1          |
| `muted`                  | `#aaa59d`                         | 보조 글자                     | 8.6:1           |
| `subtle`                 | `#8a867f`                         | 아주 약한 글자(바탕 위에서만) | 5.6:1           |
| `signal`                 | `#f4e04d`                         | 진행·초점·강조 숫자           | 14:1 이상       |
| `warn` / `danger` / `ok` | `#f2a65a` / `#ff7a6b` / `#8fd4a4` | 곧 만료 / 만료·결품 / 완료    | 4.5:1 이상      |

- 글꼴: 제목·버튼·캡션 Barlow Condensed(400·500·600), 부제 PT Serif Italic, 본문 시스템 고딕. 한글 부제는 `font-synthesis: none`으로 가짜 기울임을 막습니다.
- 화면 축별: 첫 화면 728px, 점주 앱 최대 560px(아래 탭 막대), 피킹·어드민 1080px(피킹은 56px 큰 버튼과 오른쪽 진행 패널)

## 접근성

- 초점: `:focus-visible` 신호색 2px 외곽선(3px 띄움). 조작 크기 44px 이상(피킹 56px).
- 본문 바로가기(모든 앱의 첫 Tab), 화면을 옮기면 본문으로 초점 이동, 페이지마다 고유한 `<title>`
- 바뀌는 안내 `role="status"`, 오류 `role="alert"`, 입력 오류는 `aria-invalid`·`aria-describedby`와 첫 오류 칸 초점
- 가로로 넘치는 표는 이름 있는 `role="region"`(`tabIndex=0`)으로 감싸 키보드로 스크롤
- `prefers-reduced-motion`이면 등장 연출과 전환을 멈춤
- 자동 검사: ESLint jsx-a11y(웹), axe(Playwright, WCAG 2.2 AA 태그), html-validate. 점주 앱의 RN 컴포넌트는 jsx-a11y 대상이 아니라 axe로 봅니다.

## 로고

- 팬케이크 일러스트: [Pancake with honey and butter vector illustration](https://www.vecteezy.com/vector-art/20560547-pancake-with-honey-and-butter-vector-illustration) — DnD Food Illustrator, [Vecteezy](https://www.vecteezy.com/)(Free License, 저작자 표기 필요). 표기는 README 서드파티 고지와 첫 화면 바닥글에 있습니다(`logoCredit`).
- 원본 `libs/ui/src/brand/logo-original.jpg`(1920×1920, 갈색 바탕)에서 가장자리와 이어진 바탕색(그림자 포함)만 지우고 가장자리를 부드럽게 해 투명 이미지로 만들었습니다. 어두운 사이트 바탕(`#050608`)에서 주황·크림색 팬케이크가 또렷이 보입니다.
- 파일: `logo-160/320/640.webp`(웹 `srcset`), `logo-640.png`(네이티브), `favicon.ico`(16·32·48, 투명, 여백 없이 크게), `icon-512.png`·`apple-touch-icon.png`(사이트 바탕 위), `og-image.png`(1200×630, 로고 + E2E + 한 줄 소개, 저장소 글꼴로 렌더링)
- 다시 만들 때: Pillow로 바탕 지우기(색 거리 약 46 이하, 가장자리에서 이어진 영역) → 크기별 저장, OG는 Playwright로 HTML을 찍어 만듭니다. 같은 이름으로 바꾸면 웹·점주 앱·파비콘·OG가 모두 따라 바뀝니다.
- 대체 텍스트는 "E2E". 머리글처럼 옆에 "E2E" 글자가 있으면 장식(`alt=""`)으로 둡니다.
