import AsyncStorage from '@react-native-async-storage/async-storage';
export const trace = { mode: '' };
export const loadMode = async () => {
  trace.mode = (await AsyncStorage.getItem('trace/mode').catch(() => null)) ?? '';
  console.error('診斷：模式', trace.mode);
};
// 主執行緒卡住時，畫面更新的間隔會變長
let last = 0;
const tick = (now: number) => {
  if (last && now - last > 300) console.error('診斷：卡住毫秒', Math.round(now - last));
  last = now;
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
