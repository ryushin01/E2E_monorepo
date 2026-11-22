/**
 * 로고 모양 읽기. 로고는 `logo.svg` 한 파일에만 있고, 웹·네이티브 컴포넌트와 파비콘은
 * 모두 이 함수로 그 파일의 viewBox와 path를 읽어 그립니다. 로고를 바꾸려면 `logo.svg`만 바꾸면 됩니다.
 */
export interface LogoShape {
  viewBox: string;
  width: number;
  height: number;
  paths: string[];
}

export function parseLogoSvg(raw: string): LogoShape {
  const viewBox = /viewBox="([^"]+)"/.exec(raw)?.[1];
  if (!viewBox) throw new Error("logo.svg에 viewBox가 없습니다");
  const [, , width, height] = viewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (!width || !height) throw new Error(`logo.svg의 viewBox가 올바르지 않습니다: ${viewBox}`);
  const paths = [...raw.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((match) => match[1] ?? "");
  if (paths.length === 0) throw new Error("logo.svg에 path가 없습니다");
  return { viewBox, width, height, paths };
}

export interface FaviconOptions {
  /** 바탕색(어두운 색이어야 흰 로고가 보임) */
  background: string;
  foreground: string;
}

/** 어두운 둥근 사각형 위에 흰 로고를 얹은 파비콘 SVG */
export function createFaviconSvg(shape: LogoShape, options: FaviconOptions): string {
  const size = 64;
  const box = 44;
  const scale = box / Math.max(shape.width, shape.height);
  const x = (size - shape.width * scale) / 2;
  const y = (size - shape.height * scale) / 2;
  const paths = shape.paths.map((d) => `<path fill="${options.foreground}" d="${d}"/>`).join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">` +
    `<rect width="${size}" height="${size}" rx="14" fill="${options.background}"/>` +
    `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(5)})">${paths}</g>` +
    `</svg>`
  );
}
