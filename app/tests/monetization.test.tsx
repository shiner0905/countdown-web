import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as store from 'expo-iap';
import mobileAds, { AdsConsent } from 'react-native-google-mobile-ads';
import App from '../App';
import { REMOVE_ADS_PRODUCT_ID } from '../src/monetization/settings';

const purchase = { productId: REMOVE_ADS_PRODUCT_ID, purchaseState: 'purchased', transactionId: '1' };
const purchases = store.getAvailablePurchases as jest.Mock;
const products = store.fetchProducts as jest.Mock;
const request = store.requestPurchase as jest.Mock;
const consentInfo = AdsConsent.getConsentInfo as jest.Mock;
const initialize = mobileAds().initialize as jest.Mock;
const listen = store.purchaseUpdatedListener as jest.Mock;

/** 假裝 Apple 送來一筆完成的交易 */
const appleSends = (item: object) => act(async () => listen.mock.calls.at(-1)![0](item));

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  purchases.mockResolvedValue([]);
  products.mockResolvedValue([{ displayPrice: 'NT$90' }]);
  consentInfo.mockResolvedValue({ canRequestAds: true });
});

const open = async () => {
  await render(<App />);
  await screen.findByText('倒數日');
};

describe('廣告', () => {
  // 這一項要排第一：廣告只啟動一次，後面的測試就不會再呼叫 initialize
  test('不能載入廣告時（例如還沒同意）不啟動、不顯示', async () => {
    consentInfo.mockResolvedValue({ canRequestAds: false });
    await open();
    await screen.findByText('去除廣告 NT$90');
    await waitFor(() => expect(consentInfo).toHaveBeenCalled());
    expect(screen.queryByTestId('banner')).toBeNull();
    expect(initialize).not.toHaveBeenCalled();
  });

  test('買過的人連廣告程式都不啟動', async () => {
    purchases.mockResolvedValue([purchase]);
    await open();
    expect(await screen.findByText('已去除廣告，謝謝支持。')).toBeTruthy();
    expect(screen.queryByTestId('banner')).toBeNull();
    expect(AdsConsent.gatherConsent).not.toHaveBeenCalled();
    expect(initialize).not.toHaveBeenCalled();
  });

  test('沒買過會看到橫幅，只要非個人化廣告，用的是 Google 測試 ID', async () => {
    await open();
    const banner = await screen.findByTestId('banner');
    expect(banner.props.requestOptions).toEqual({ requestNonPersonalizedAdsOnly: true });
    expect(banner.props.unitId).toMatch(/^ca-app-pub-3940256099942544\//);
    expect(initialize).toHaveBeenCalledTimes(1);
  });

  test('規定要能改同意的地區，才出現廣告隱私設定', async () => {
    consentInfo.mockResolvedValue({ canRequestAds: true, privacyOptionsRequirementStatus: 'REQUIRED' });
    await open();
    await fireEvent.press(await screen.findByText('廣告隱私設定'));
    expect(AdsConsent.showPrivacyOptionsForm).toHaveBeenCalled();
  });
});

describe('買斷去廣告', () => {
  test('買完橫幅馬上消失，並告訴 Apple 已經完成', async () => {
    await open();
    await screen.findByTestId('banner');
    request.mockImplementationOnce(async () => {
      purchases.mockResolvedValue([purchase]);
      return purchase;
    });
    await fireEvent.press(await screen.findByText('去除廣告 NT$90'));
    await appleSends(purchase);

    expect(await screen.findByText('已去除廣告，謝謝支持。')).toBeTruthy();
    expect(screen.queryByTestId('banner')).toBeNull();
    expect(request).toHaveBeenCalledWith({
      request: { apple: { sku: REMOVE_ADS_PRODUCT_ID } },
      type: 'in-app',
    });
    expect(store.finishTransaction).toHaveBeenCalledWith({ purchase, isConsumable: false });
  });

  test('自己按取消，不顯示錯誤，廣告還在', async () => {
    request.mockRejectedValueOnce({ code: 'user-cancelled' });
    await open();
    await fireEvent.press(await screen.findByText('去除廣告 NT$90'));
    expect(await screen.findByText('去除廣告 NT$90')).toBeTruthy();
    expect(screen.queryByText(/沒有完成/)).toBeNull();
    expect(screen.getByTestId('banner')).toBeTruthy();
  });

  test('付款出錯會說明，廣告還在', async () => {
    request.mockRejectedValueOnce({ code: 'network-error' });
    await open();
    await fireEvent.press(await screen.findByText('去除廣告 NT$90'));
    expect(await screen.findByText(/沒有完成/)).toBeTruthy();
    expect(screen.getByTestId('banner')).toBeTruthy();
  });

  test('等家長同意時先說明，同意後自動去除廣告', async () => {
    request.mockRejectedValueOnce({ code: 'deferred-payment' });
    await open();
    await fireEvent.press(await screen.findByText('去除廣告 NT$90'));
    expect(await screen.findByText(/等家長同意/)).toBeTruthy();
    purchases.mockResolvedValue([purchase]);
    await appleSends(purchase);
    expect(await screen.findByText('已去除廣告，謝謝支持。')).toBeTruthy();
  });

  test('恢復購買找得回來', async () => {
    await open();
    (store.syncIOS as jest.Mock).mockImplementationOnce(async () => {
      purchases.mockResolvedValue([purchase]);
      return true;
    });
    await fireEvent.press(await screen.findByText('恢復購買'));
    expect(await screen.findByText('已去除廣告，謝謝支持。')).toBeTruthy();
  });

  test('沒買過按恢復購買，會說這個帳號沒買過', async () => {
    await open();
    await fireEvent.press(await screen.findByText('恢復購買'));
    expect(await screen.findByText('這個 Apple 帳號沒有買過去廣告。')).toBeTruthy();
  });

  test('別的商品不會去除廣告', async () => {
    purchases.mockResolvedValue([{ ...purchase, productId: 'other' }]);
    await open();
    await appleSends({ ...purchase, productId: 'other' });
    expect(await screen.findByTestId('banner')).toBeTruthy();
    expect(store.finishTransaction).not.toHaveBeenCalled();
  });

  test('買過的人問不到 Apple 時，也不會又看到廣告', async () => {
    purchases.mockResolvedValue([purchase]);
    await open();
    await screen.findByText('已去除廣告，謝謝支持。');
    await screen.unmount();
    purchases.mockRejectedValue(new Error('沒網路'));
    await open();
    expect(await screen.findByText('已去除廣告，謝謝支持。')).toBeTruthy();
    expect(screen.queryByTestId('banner')).toBeNull();
  });

  test('退款之後，廣告會回來', async () => {
    purchases.mockResolvedValue([purchase]);
    await open();
    await screen.findByText('已去除廣告，謝謝支持。');
    await screen.unmount();
    purchases.mockResolvedValue([]);
    await open();
    expect(await screen.findByTestId('banner')).toBeTruthy();
  });

  test('拿不到價格時不能買，可以再試一次', async () => {
    products.mockRejectedValueOnce(new Error('沒網路'));
    await open();
    await fireEvent.press(await screen.findByText('連不到 App Store，再試一次'));
    expect(await screen.findByText('去除廣告 NT$90')).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });
});
