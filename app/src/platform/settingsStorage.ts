/**
 * App 自己的設定：置頂哪一筆、要不要每晚通知。
 * 跟倒數日分開存，所以舊資料照樣能讀，網頁版共用的 src/core 也不用改。
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const SETTINGS_KEY = 'countdown-app/settings';

export interface Settings {
  /** 固定放在大日曆卡上的那一筆 */
  pinnedId: string | null;
  /** 每晚 12 點通知的總開關 */
  midnightNotice: boolean;
  /** 不要列進通知的。存「不要的」，新加的就會自動列入。 */
  mutedIds: string[];
}

export const DEFAULT_SETTINGS: Settings = { pinnedId: null, midnightNotice: false, mutedIds: [] };

/** 手機讀不到時會丟出錯誤，跟倒數日一樣由呼叫的人處理。內容看不懂就用預設值。 */
export async function loadSettings(): Promise<Settings> {
  const text = await AsyncStorage.getItem(SETTINGS_KEY);
  if (text === null) return DEFAULT_SETTINGS;
  try {
    const { pinnedId, midnightNotice, mutedIds } = JSON.parse(text);
    return {
      pinnedId: typeof pinnedId === 'string' ? pinnedId : null,
      midnightNotice: midnightNotice === true,
      mutedIds: Array.isArray(mutedIds) ? mutedIds.filter((id) => typeof id === 'string') : [],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const saveSettings = (settings: Settings): Promise<void> =>
  AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

/** 一筆倒數日自己的選項，在表單裡改 */
export interface EventOptions {
  pinned: boolean;
  inNotice: boolean;
}

export const optionsOf = (settings: Settings, id: string): EventOptions => ({
  pinned: settings.pinnedId === id,
  inNotice: !settings.mutedIds.includes(id),
});

/** 只能置頂一筆，所以置頂新的，舊的就自動取消。 */
export function applyOptions(settings: Settings, id: string, options: EventOptions): Settings {
  const pinnedId = options.pinned ? id : settings.pinnedId === id ? null : settings.pinnedId;
  const others = settings.mutedIds.filter((muted) => muted !== id);
  return { ...settings, pinnedId, mutedIds: options.inNotice ? others : [...others, id] };
}

/** 刪掉一筆時，把它的置頂和通知選項也清掉 */
export const forgetEvent = (settings: Settings, id: string): Settings =>
  applyOptions(settings, id, { pinned: false, inNotice: true });
