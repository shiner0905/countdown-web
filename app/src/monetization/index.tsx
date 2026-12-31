import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import { isRunningInExpoGo } from 'expo';
import type { RemoveAds } from './useRemoveAds';

/**
 * 廣告和買斷的入口。畫面只用這裡的三個元件，不直接碰廣告或購買的套件。
 *
 * Expo Go 裡沒有這兩個套件的原生程式，光是 import 就會當掉。
 * 所以在 Expo Go 裡不載入它們，畫面上也就沒有廣告和購買，其他功能照常。
 */
const load = () => ({
  useRemoveAds: (require('./useRemoveAds') as typeof import('./useRemoveAds')).useRemoveAds,
  BannerSlot: (require('./BannerSlot') as typeof import('./BannerSlot')).BannerSlot,
  RemoveAdsCard: (require('./RemoveAdsCard') as typeof import('./RemoveAdsCard')).RemoveAdsCard,
});

const native = isRunningInExpoGo() ? null : load();
const Context = createContext<RemoveAds | null>(null);

const WithPurchases: ComponentType<{ children: ReactNode }> = ({ children }) => (
  <Context value={native!.useRemoveAds()}>{children}</Context>
);

export const MonetizationProvider = ({ children }: { children: ReactNode }) =>
  native ? <WithPurchases>{children}</WithPurchases> : children;

/** 底部橫幅。確定沒買過才會出現，買過的人連廣告程式都不會啟動。 */
export function AdBanner({ onShownChange }: { onShownChange: (shown: boolean) => void }) {
  const removeAds = useContext(Context);
  return native && removeAds?.ownership === 'free' ? <native.BannerSlot onShownChange={onShownChange} /> : null;
}

/** 清單最下面的購買按鈕 */
export function RemoveAdsSection() {
  const removeAds = useContext(Context);
  return native && removeAds ? <native.RemoveAdsCard removeAds={removeAds} /> : null;
}
