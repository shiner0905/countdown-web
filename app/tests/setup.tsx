// 測試在電腦上跑，沒有 iPhone 的原生功能，這幾個用替身代替。
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: View };
});
// 測試環境預設會被當成 Expo Go，這裡改成一般的 App
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => false }));
jest.mock('react-native-google-mobile-ads', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: jest.fn(() => ({
      initialize: mockAds.initialize,
      setRequestConfiguration: mockAds.setRequestConfiguration,
    })),
    AdsConsent: mockAds.consent,
    AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: 'REQUIRED' },
    BannerAd: (props: object) => <View testID="banner" {...props} />,
    BannerAdSize: { BANNER: 'BANNER' },
    MaxAdContentRating: { G: 'G' },
  };
});
jest.mock('expo-iap', () => mockStore);
jest.mock('expo-notifications', () => mockNotices);

// 測試裡用這兩個假裝 Google 和 Apple 的回應
const mockAds = {
  initialize: jest.fn(async () => []),
  setRequestConfiguration: jest.fn(async () => undefined),
  consent: {
    gatherConsent: jest.fn(async () => ({})),
    getConsentInfo: jest.fn(async () => ({ canRequestAds: true })),
    showPrivacyOptionsForm: jest.fn(async () => ({})),
  },
};
const mockStore = {
  __esModule: true,
  ErrorCode: { UserCancelled: 'user-cancelled', DeferredPayment: 'deferred-payment', Pending: 'pending' },
  initConnection: jest.fn(async () => true),
  fetchProducts: jest.fn(async (): Promise<object[]> => [{ displayPrice: 'NT$90' }]),
  getAvailablePurchases: jest.fn(async (): Promise<object[]> => []),
  requestPurchase: jest.fn(async () => null),
  finishTransaction: jest.fn(async () => undefined),
  syncIOS: jest.fn(async () => true),
  purchaseUpdatedListener: jest.fn((_listener: (purchase: object) => void) => ({ remove: jest.fn() })),
};

// 假裝 iPhone 的通知中心，記得排了哪些
const mockPending = new Map<string, object>();
const mockNotices = {
  __esModule: true,
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  SchedulableTriggerInputTypes: { CALENDAR: 'calendar' },
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getAllScheduledNotificationsAsync: jest.fn(async () => [...mockPending.values()]),
  scheduleNotificationAsync: jest.fn(async (request: { identifier: string }) => {
    mockPending.set(request.identifier, request);
    return request.identifier;
  }),
  cancelScheduledNotificationAsync: jest.fn(async (id: string) => void mockPending.delete(id)),
};
