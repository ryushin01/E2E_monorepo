/**
 * 로고(EverSync 무한대 표시). 원본은 같은 폴더의 logo.svg이고,
 * 크기별 이미지(logo-160/320/640.webp, logo-640.png)와 파비콘·앱 아이콘·OG 이미지를
 * 이 폴더에서만 만들어 둡니다. 웹·점주 앱(RN)·파비콘 플러그인이 모두 여기서 읽습니다.
 * 로고를 바꾸려면 이 폴더의 파일만 바꾸면 됩니다(만드는 방법은 docs/design.md).
 * 4KB보다 작은 이미지는 Vite가 JS에 base64로 넣어 번들이 커지므로 ?no-inline으로 늘 파일로 둡니다.
 */
import logo160 from "./logo-160.webp?no-inline";
import logo320 from "./logo-320.webp?no-inline";
import logo640 from "./logo-640.webp?no-inline";
import logoPng from "./logo-640.png?no-inline";

export interface LogoSource {
  src: string;
  width: number;
}

export const logoImage = {
  /** 원본(logo.svg) 비율: 정사각형 */
  width: 640,
  height: 640,
  /** 대체 텍스트 */
  alt: "EverSync",
  sources: [
    { src: logo160, width: 160 },
    { src: logo320, width: 320 },
    { src: logo640, width: 640 },
  ] satisfies LogoSource[],
  /** WebP를 못 읽는 곳(네이티브 등)에서 쓰는 PNG */
  png: logoPng,
} as const;

/** 높이에 맞춘 너비 */
export function logoWidthFor(height: number): number {
  return Math.round((height * logoImage.width) / logoImage.height);
}

/** img srcset 문자열 */
export function logoSrcSet(): string {
  return logoImage.sources.map((source) => `${source.src} ${source.width}w`).join(", ");
}
