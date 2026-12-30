import { useColorScheme } from 'react-native';

/** 顏色跟網頁版的 styles.css 一樣。React Native 沒有 CSS 變數，改用一般的物件。 */
const light = {
  dark: false,
  wall: '#c8201c',
  wallInk: '#ffffff',
  background: '#ffffff',
  ink: '#1b1716',
  soft: '#6a6260',
  line: '#e7e1df',
  accent: '#c8201c',
  field: '#f6f3f2',
  paper: '#ffffff',
};

export type Theme = typeof light;

const dark: Theme = {
  dark: true,
  wall: '#7f1512',
  wallInk: '#ffffff',
  background: '#171312',
  ink: '#f5efed',
  soft: '#b3a9a6',
  line: '#37302e',
  accent: '#ff8076',
  field: '#241e1d',
  paper: '#f7f2f0',
};

/** 日曆紙在深色模式也是白的，像真的紙，所以紙上的顏色固定 */
export const paperInk = { text: '#1b1716', soft: '#6a6260', accent: '#c8201c', binding: '#2a2322' };

/** iPhone 內建的窄體數字 */
export const numberFont = 'AvenirNextCondensed-Heavy';

export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
