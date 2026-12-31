import { useColorScheme } from 'react-native';

/** 顏色從設計圖量來。React Native 沒有 CSS 變數，用一般的物件代替。 */
const light = {
  dark: false,
  background: '#f4f0e5', // 整頁的米白底
  paper: '#fbfaf5', // 日曆紙、清單和表單的卡片
  sheets: ['#e9e5dc', '#dcd7cd'], // 日曆紙下面疊著的兩張
  ink: '#1b1713',
  soft: '#6a6258',
  faint: '#7c766a', // 月曆的週幾
  line: '#e4ddd3',
  accent: '#b83932', // 天數、文字按鈕、錯誤
  button: '#b83932', // 紅底的按鈕和選到的日子
  band: '#b74137', // 日曆紙頂端
  chip: '#f0ebdf', // 日期、購買按鈕的底色
  pill: '#f5e1da', // 「還有 33 天」小標籤
  shadow: 'rgba(80, 60, 40, 0.22)',
};

export type Theme = typeof light;

const dark: Theme = {
  dark: true,
  background: '#201d18',
  paper: '#282320',
  sheets: ['#231e1b', '#1d1916'],
  ink: '#f2ebe1',
  soft: '#a8a197',
  faint: '#8f8983',
  line: '#3a3430',
  accent: '#e06158',
  button: '#c1463e',
  band: '#8c3129',
  chip: '#3d3532',
  pill: '#432e29',
  shadow: 'rgba(0, 0, 0, 0.45)',
};

/** 紅底上的字，淺色深色都一樣 */
export const onButton = '#fffaf3';

/** 卡片的圓角 */
export const cardRadius = 14;

export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
