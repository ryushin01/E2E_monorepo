import { logoImage, logoSrcSet, logoWidthFor } from "../brand";

interface LogoProps {
  /** 높이(px). 너비는 비율대로 */
  size?: number;
  /** 옆에 "EverSync" 글자가 없으면 true(대체 텍스트 "EverSync"), 있으면 장식(alt="") */
  labelled?: boolean;
  className?: string;
}

/** 로고 이미지는 brand 폴더 한 곳에서만 옵니다(번들에 들어가 오프라인에서도 보임) */
export function Logo({ size = 24, labelled = false, className }: LogoProps) {
  const width = logoWidthFor(size);
  const fallback = logoImage.sources[1] ?? logoImage.sources[0];
  return (
    <img
      src={fallback?.src}
      srcSet={logoSrcSet()}
      sizes={`${width}px`}
      width={width}
      height={size}
      alt={labelled ? logoImage.alt : ""}
      decoding="async"
      className={className}
    />
  );
}
