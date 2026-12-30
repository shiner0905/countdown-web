import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ErrorCode,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseUpdatedListener,
  requestPurchase,
  syncIOS,
} from 'expo-iap';
import { REMOVE_ADS_PRODUCT_ID as PRODUCT_ID } from './settings';

export const OWNED_KEY = 'countdown-app/remove-ads';

/**
 * 「一次買斷去廣告」的狀態。
 *
 * 有沒有買過，以 Apple 的紀錄為準（StoreKit），換手機也找得回來。
 * 手機裡另外記一份，只在問不到 Apple 時用，免得買過的人偶爾又看到廣告。
 */
export function useRemoveAds() {
  // checking：還不知道有沒有買，這時先不載入廣告
  const [ownership, setOwnership] = useState<'checking' | 'free' | 'owned'>('checking');
  const [price, setPrice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const connected = useRef<Promise<unknown> | null>(null);

  /** 連上 App Store。失敗的話，下次呼叫會重新連。 */
  const connect = useCallback(() => {
    connected.current ??= initConnection().catch((error) => {
      connected.current = null;
      throw error;
    });
    return connected.current;
  }, []);

  /** 問 Apple 有沒有買過。回傳有沒有；問不到會丟出錯誤。 */
  const askApple = useCallback(async () => {
    await connect();
    const purchases = await getAvailablePurchases();
    const owned = purchases.some((purchase) => purchase.productId === PRODUCT_ID);
    setOwnership(owned ? 'owned' : 'free');
    // 記不進去沒關係，下次再問 Apple 就好
    await (owned ? AsyncStorage.setItem(OWNED_KEY, '1') : AsyncStorage.removeItem(OWNED_KEY)).catch(
      () => {},
    );
    return owned;
  }, [connect]);

  const check = useCallback(async () => {
    try {
      await askApple();
    } catch {
      const remembered = await AsyncStorage.getItem(OWNED_KEY).catch(() => null);
      // 已經確認過的就不動，只有一開始還不知道時才用記下來的
      setOwnership((now) => (now === 'checking' ? (remembered ? 'owned' : 'free') : now));
    }
  }, [askApple]);

  const loadPrice = useCallback(async () => {
    try {
      await connect();
      const products = await fetchProducts({ skus: [PRODUCT_ID], type: 'in-app' });
      setPrice(products?.[0]?.displayPrice ?? null);
    } catch {
      setPrice(null);
    }
  }, [connect]);

  useEffect(() => {
    // 付款完成、家長同意、在別台裝置買的，都從這裡進來
    const purchases = purchaseUpdatedListener(async (purchase) => {
      if (purchase.productId !== PRODUCT_ID || purchase.purchaseState !== 'purchased') return;
      try {
        if (await askApple()) {
          setMessage(null);
          await finishTransaction({ purchase, isConsumable: false }); // 告訴 Apple 已經給了
        }
      } catch {
        // 沒完成的交易，Apple 下次打開 App 會再送一次
      }
    });
    void check();
    void loadPrice();
    // 回到 App 時再對一次，退款之後廣告才會回來
    const active = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    return () => {
      purchases.remove();
      active.remove();
    };
  }, [askApple, check, loadPrice]);

  const run = async (action: () => Promise<string | null>) => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await action());
    } catch (error) {
      setMessage(explain(error));
    } finally {
      setBusy(false);
    }
  };

  return {
    ownership,
    price,
    busy,
    message,
    reloadPrice: () => run(async () => (await loadPrice(), null)),
    buy: () =>
      run(async () => {
        await connect();
        await requestPurchase({ request: { apple: { sku: PRODUCT_ID } }, type: 'in-app' });
        await askApple();
        return null;
      }),
    restore: () =>
      run(async () => {
        await connect();
        await syncIOS(); // 會請使用者登入 Apple 帳號，所以只在按了「恢復購買」時才呼叫
        return (await askApple()) ? null : '這個 Apple 帳號沒有買過去廣告。';
      }),
  };
}

function explain(error: unknown): string | null {
  const code = (error as { code?: string } | null)?.code;
  if (code === ErrorCode.UserCancelled) return null; // 自己按取消，不用再說明
  if (code === ErrorCode.DeferredPayment || code === ErrorCode.Pending) {
    return '已經送出，等家長同意後就會自動去除廣告。';
  }
  return '沒有完成，請確認網路後再試一次。';
}

export type RemoveAds = ReturnType<typeof useRemoveAds>;
