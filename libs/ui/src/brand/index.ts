import logoRaw from "./logo.svg?raw";
import { type LogoShape, parseLogoSvg } from "./shape";

export { createFaviconSvg, type LogoShape, parseLogoSvg } from "./shape";

/** 로고 모양(웹·네이티브 공통). 원본은 같은 폴더의 logo.svg */
export const logoShape: LogoShape = parseLogoSvg(logoRaw);
