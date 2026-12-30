import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../ui/theme';
import { startAds } from './ads';
import { BANNER_UNIT_ID } from './settings';

/** 畫面最下面的廣告橫幅。廣告真的載入了才佔位置，沒網路時不會留一塊空白。 */
export function BannerSlot() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (ready) return;
    let mounted = true;
    const start = () =>
      void startAds().then((ok) => {
        if (mounted && ok) setReady(true);
      });
    start();
    // 一開始沒網路的話，回到 App 時再試
    const active = AppState.addEventListener('change', (state) => {
      if (state === 'active') start();
    });
    return () => {
      mounted = false;
      active.remove();
    };
  }, [ready]);

  if (!ready) return null;
  return (
    <View
      style={
        loaded && [
          styles.slot,
          {
            paddingBottom: insets.bottom,
            borderTopColor: theme.line,
            backgroundColor: theme.background,
          },
        ]
      }
    >
      <BannerAd
        unitId={BANNER_UNIT_ID}
        size={BannerAdSize.BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => setLoaded(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { alignItems: 'center', paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth },
});
