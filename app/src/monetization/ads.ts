import mobileAds, { AdsConsent, MaxAdContentRating } from 'react-native-google-mobile-ads';

import { trace } from '../trace';

let started: Promise<boolean> | null = null;

/**
 * 準備廣告，只會真的做一次。回傳可不可以載入廣告。
 *
 * 1. 先問 Google 這個地區要不要使用者同意。台灣不用，歐洲會跳出說明。
 * 2. 可以的話才啟動廣告。只顯示適合所有年齡的廣告。
 *
 * 沒有用 Apple 的「允許追蹤」視窗：這個 App 只要非個人化廣告，不需要拿廣告識別碼。
 */
export function startAds(): Promise<boolean> {
  started ??= prepare().then(
    (ready) => {
      if (!ready) started = null; // 還不行（例如沒網路），下次再試
      return ready;
    },
    () => {
      started = null;
      return false;
    },
  );
  return started;
}

async function prepare(): Promise<boolean> {
  if (trace.mode === 'noads') return false;
  console.error('診斷：廣告開始');
  // 問不到時不算失敗，上次的答案可能還有效
  await AdsConsent.gatherConsent().catch(() => {});
  const { canRequestAds } = await AdsConsent.getConsentInfo();
  if (!canRequestAds) return false;
  await mobileAds().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.G });
  await mobileAds().initialize();
  console.error('診斷：廣告好了');
  return true;
}
