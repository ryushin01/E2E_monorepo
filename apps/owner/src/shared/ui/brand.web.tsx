// 웹 데모: react-native-web 위에서도 DOM <img>(srcset)와 lucide-react를 씀(react-native-svg 웹 빌드가 네이티브 모듈을 끌어와서)
import { logoImage, logoSrcSet, logoWidthFor } from "@e2e/ui/brand";
import { ClipboardList, Minus, Package, Plus, ShoppingBasket } from "lucide-react";

/** 로고 이미지는 @e2e/ui의 brand 폴더 한 곳에서만 옵니다. 옆에 "E2E" 글자가 있으면 장식(alt="") */
export function Logo({ size = 22, labelled = false }: { size?: number; labelled?: boolean }) {
  const width = logoWidthFor(size);
  return (
    <img
      src={logoImage.sources[1]?.src}
      srcSet={logoSrcSet()}
      sizes={`${width}px`}
      width={width}
      height={size}
      alt={labelled ? logoImage.alt : ""}
      decoding="async"
    />
  );
}

export const Icons = { ClipboardList, Minus, Package, Plus, ShoppingBasket };
