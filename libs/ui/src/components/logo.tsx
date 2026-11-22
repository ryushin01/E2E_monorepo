import { logoShape } from "../brand";

interface LogoProps {
  /** 높이(px). 너비는 비율대로 */
  size?: number;
  /** 넣으면 이름 있는 이미지, 없으면 장식(aria-hidden) */
  title?: string;
  className?: string;
}

/** 로고 모양은 brand/logo.svg 한 곳에서만 옵니다 */
export function Logo({ size = 24, title, className }: LogoProps) {
  const width = Math.round((size * logoShape.width) / logoShape.height);
  const a11y = title ? { role: "img", "aria-label": title } : { "aria-hidden": true };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={logoShape.viewBox}
      width={width}
      height={size}
      className={className}
      focusable="false"
      {...a11y}
    >
      {logoShape.paths.map((d) => (
        <path key={d} d={d} fill="#fff" />
      ))}
    </svg>
  );
}
