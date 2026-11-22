/**
 * 로고(팬케이크 일러스트). 원본은 같은 폴더의 logo-original.jpg이고,
 * 바탕을 걷어 낸 투명 이미지(logo-160/320/640.webp, logo-640.png)와 파비콘·앱 아이콘·OG 이미지를
 * 이 폴더에서만 만들어 둡니다. 웹·점주 앱(RN)·파비콘 플러그인이 모두 여기서 읽습니다.
 * 로고를 바꾸려면 이 폴더의 파일만 바꾸면 됩니다(만드는 방법은 docs/design.md).
 */
import logo160 from "./logo-160.webp";
import logo320 from "./logo-320.webp";
import logo640 from "./logo-640.webp";
import logoPng from "./logo-640.png";

export interface LogoSource {
  src: string;
  width: number;
}

export const logoImage = {
  /** 원본(바탕을 걷어 낸 뒤) 비율 */
  width: 1454,
  height: 1157,
  /** 대체 텍스트 */
  alt: "E2E",
  sources: [
    { src: logo160, width: 160 },
    { src: logo320, width: 320 },
    { src: logo640, width: 640 },
  ] satisfies LogoSource[],
  /** WebP를 못 읽는 곳(네이티브 등)에서 쓰는 PNG */
  png: logoPng,
} as const;

/** 로고 일러스트 출처(무료 라이선스, 저작자 표기 필요) */
export const logoCredit = {
  title: "Pancake with honey and butter vector illustration",
  author: "DnD Food Illustrator",
  site: "Vecteezy",
  url: "https://www.vecteezy.com/vector-art/20560547-pancake-with-honey-and-butter-vector-illustration",
  siteUrl: "https://www.vecteezy.com/",
} as const;

/** 높이에 맞춘 너비 */
export function logoWidthFor(height: number): number {
  return Math.round((height * logoImage.width) / logoImage.height);
}

/** img srcset 문자열 */
export function logoSrcSet(): string {
  return logoImage.sources.map((source) => `${source.src} ${source.width}w`).join(", ");
}
