// 웹 데모: react-native-web 위에서는 DOM SVG와 lucide-react를 씀(react-native-svg 웹 빌드가 네이티브 모듈을 끌어와서)
import { logoShape } from "@e2e/ui/brand";
import { ClipboardList, Minus, Package, Plus, ShoppingBasket } from "lucide-react";

/** 로고 모양은 @e2e/ui의 logo.svg 한 곳에서만 옵니다 */
export function Logo({ size = 22 }: { size?: number }) {
  const width = Math.round((size * logoShape.width) / logoShape.height);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={size}
      viewBox={logoShape.viewBox}
      aria-hidden="true"
      focusable="false"
    >
      {logoShape.paths.map((d) => (
        <path key={d} d={d} fill="#fff" />
      ))}
    </svg>
  );
}

export const Icons = { ClipboardList, Minus, Package, Plus, ShoppingBasket };
