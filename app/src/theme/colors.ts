import { useColorScheme } from 'react-native';

/** 色票。名稱和數值照改版規格，註明「規格原值」的是為了看得清楚而調過的。 */
const light = {
  dark: false,
  bgPrimary: '#F7F3EC', // 主畫面背景
  bgSheet: '#F7F3EC', // 表單背景
  surfaceCard: '#FDFBF7', // 撕曆卡片、清單和表單的卡片
  surfaceElevated: '#F2ECE1', // 日期按鈕、按下時的底色
  borderSubtle: '#E6DFD3', // 外框和分隔線
  borderTearLine: '#D8CFC2', // 撕曆卡片的虛線
  accentPrimary: '#B5382A', // 紅底按鈕、箭頭、選到的日子
  accentBinding: '#B5382A', // 撕曆卡片頂端的裝訂條
  accentNumber: '#B5382A', // 倒數的數字
  accentText: '#B5382A', // 一般大小的紅字：儲存、刪除、錯誤
  accentBadgeBg: '#F3DFDC', // 「還有 33 天」標籤
  accentBadgeText: '#A93528',
  textPrimary: '#231F1D',
  textSecondary: '#6E655E',
  textMuted: '#766D66', // 規格原值 #8F867E，對比 3.2，調到 4.5 以上
  stack: ['#EFE9DE', '#E3DBCE'], // 卡片下面疊著的兩張紙
  shadow: 'rgba(0, 0, 0, 0.08)',
};

export type Theme = typeof light;

const dark: Theme = {
  dark: true,
  bgPrimary: '#1C1917',
  bgSheet: '#1E1B18',
  surfaceCard: '#282421',
  surfaceElevated: '#332E2A',
  borderSubtle: '#3B3531',
  borderTearLine: '#4A423C',
  accentPrimary: '#C84B3E',
  accentBinding: '#8F3027',
  accentNumber: '#E06255',
  accentText: '#E8766A', // 規格用 accentPrimary，在深色底上的對比只有 3.7
  accentBadgeBg: '#3E2623',
  accentBadgeText: '#E8766A',
  textPrimary: '#F4EFEA',
  textSecondary: '#A89F96',
  textMuted: '#938A82', // 規格原值 #7D756D，對比 3.4
  stack: ['#231F1C', '#1F1B19'],
  shadow: 'rgba(0, 0, 0, 0.35)',
};

/** 紅底上的字，淺色深色都一樣 */
export const onAccent = '#FFFFFF';

export const colors = { light, dark };

export const useTheme = (): Theme => colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
