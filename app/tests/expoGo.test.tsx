import { render, screen } from '@testing-library/react-native';

// Expo Go 裡沒有這兩個套件的原生程式，只要一載入就會當掉。這裡假裝會當掉，確認真的沒有載入。
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => true }));
jest.mock('react-native-google-mobile-ads', () => {
  throw new Error('Expo Go 裡不該載入廣告');
});
jest.mock('expo-iap', () => {
  throw new Error('Expo Go 裡不該載入購買');
});

test('在 Expo Go 裡沒有廣告和購買，其他照常', async () => {
  const App = (require('../App') as typeof import('../App')).default;
  await render(<App />);
  expect(await screen.findByText('在等哪一天？')).toBeTruthy();
  expect(screen.queryByText(/去除廣告/)).toBeNull();
});
