// 네이티브: react-native-svg로 그림. 웹은 brand.web.tsx
import { logoShape } from "@e2e/ui/brand";
import { ClipboardList, Minus, Package, Plus, ShoppingBasket } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";

/** 로고 모양은 @e2e/ui의 logo.svg 한 곳에서만 옵니다 */
export function Logo({ size = 22 }: { size?: number }) {
  const width = Math.round((size * logoShape.width) / logoShape.height);
  return (
    <Svg width={width} height={size} viewBox={logoShape.viewBox} aria-hidden>
      {logoShape.paths.map((d) => (
        <Path key={d} d={d} fill="#fff" />
      ))}
    </Svg>
  );
}

export const Icons = { ClipboardList, Minus, Package, Plus, ShoppingBasket };
