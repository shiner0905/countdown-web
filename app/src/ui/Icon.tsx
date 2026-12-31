import type { ColorValue } from 'react-native';
import { SymbolView, type SFSymbol } from 'expo-symbols';

/** iPhone 內建的圖示（SF Symbols）。旁邊都有文字或說明，所以朗讀時略過圖示。 */
export function Icon({ name, size, color }: { name: SFSymbol; size: number; color: ColorValue }) {
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      weight="medium"
      accessibilityElementsHidden
    />
  );
}
