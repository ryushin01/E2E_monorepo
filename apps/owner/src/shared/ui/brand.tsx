// 네이티브: React Native Image. 웹 데모는 brand.web.tsx
import { logoImage, logoWidthFor } from "@eversync/ui/brand";
import { ClipboardList, Minus, Package, Plus, ShoppingBasket } from "lucide-react-native";
import { Image } from "react-native";

/** 로고 이미지는 @eversync/ui의 brand 폴더 한 곳에서만 옵니다. 옆에 "EverSync" 글자가 있으면 장식 */
export function Logo({ size = 22, labelled = false }: { size?: number; labelled?: boolean }) {
  return (
    <Image
      source={{ uri: logoImage.png, width: logoWidthFor(size), height: size }}
      style={{ width: logoWidthFor(size), height: size }}
      accessibilityLabel={labelled ? logoImage.alt : undefined}
      accessible={labelled}
      resizeMode="contain"
    />
  );
}

export const Icons = { ClipboardList, Minus, Package, Plus, ShoppingBasket };
