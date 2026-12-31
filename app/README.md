# 倒數日 App

網頁版的 React Native 版本，用 [Expo](https://docs.expo.dev) SDK 58。目前只做 iPhone。

有底部廣告橫幅和一次買斷去廣告，做法、打包和上架步驟見 [docs/廣告與上架.md](../docs/廣告與上架.md)。Expo Go 裡看不到這兩樣，其他功能都在。

外觀照改版規格「暖紙撕曆」，色票集中在 `src/theme/colors.ts`，淺色和深色跟著系統換。

## 置頂和每晚通知

這兩個只有 App 有，網頁版沒有。設定跟倒數日分開存（`src/platform/settingsStorage.ts`），所以舊資料照樣能讀。

- **置頂：** 在一筆的修改畫面打開，那筆就固定放在大日曆卡上，一次只能一筆。沒有置頂時放最近的。
- **每晚通知：** 總開關在主畫面的清單下面，預設關閉。每晚 12 點一則，列出還沒到和就是今天的倒數日，不出聲。每一筆可以選要不要列入。
- 每天的天數不同，所以 App 事先一天排一則（`src/notifications/plan.ts`）。iPhone 上每個 App 最多保留 [64 則](https://developer.apple.com/documentation/uikit/uilocalnotification)，這裡排 60 天，每次打開 App 會重新往後排。超過 60 天沒打開就會停，最後一則會提醒。

## 在 iPhone 上試

需要 Node.js 22.13 以上（`node -v` 可以看版本），硬碟大約留 1 GB。不用 Xcode。

1. iPhone 從 App Store 安裝 **Expo Go**，並登入 Expo 帳號。沒有帳號要先到 expo.dev 註冊。
2. 在 Mac 上執行：

   ```sh
   cd app
   npm ci
   npx expo login   # 要跟手機登入同一個帳號
   npx expo start
   ```

3. iPhone 和 Mac 連同一個 Wi-Fi，用**相機**掃終端機裡的 QR code，會用 Expo Go 打開。

這是開發模式，打開時 Mac 要開著、`expo start` 也要在執行。要變成獨立的 App，得另外打包。

App Store 上的 Expo Go 只支援最新的 SDK。Expo 出 SDK 59 之後，這個專案要跟著升級才掃得開。

## 其他指令

```sh
npm test           # 跑測試
npm run typecheck  # 檢查型別
```

## 跟網頁版比一比

| | 網頁版 | App |
| --- | --- | --- |
| 日期和資料規則 | `src/core` | **同一份** `src/core`，沒有複製 |
| 存檔 | localStorage，馬上讀到 | AsyncStorage，要等一下，所以多了「讀取中」和「讀不到」 |
| 畫面 | `<div>`、`<button>`、CSS 檔 | `<View>`、`<Pressable>`、`StyleSheet` |
| 表單 | `<dialog>` | `Modal`，iPhone 內建的卡片，往下滑可以關 |
| 選日期 | `<input type="date">` | 自己畫的月曆，跳到很遠的年份時換成 iPhone 內建的滾輪 |
| 刪除確認 | 按兩次 | iPhone 內建的確認視窗 |
| 換日 | visibilitychange | AppState |
| 打包 | Vite | Metro，設定在 `metro.config.js` |

想讀程式碼的話，建議順序是 `src/platform/eventStorage.ts` → `src/ui/useEvents.ts` → `App.tsx`，再對照網頁版同名的檔案。

網頁版裡的倒數日不會自動搬過來。

## 測試範圍

`tests/app.test.tsx` 在電腦上模擬操作：新增、修改、刪除、存檔、讀檔失敗、過午夜、從背景回來。日期計算的測試在網頁版的 `tests/`。

`tests/notices.test.tsx` 測置頂和每晚通知：跨年、每年重複、夏令時間、刪掉置頂的那筆、拒絕通知。

`tests/monetization.test.tsx` 用假的 Google 和 Apple 回應測廣告和購買，`tests/expoGo.test.tsx` 確認 Expo Go 裡不會載入它們。

推到 main 以外的分支時，GitHub 會跑測試，並在 iPhone 模擬器上實際操作一遍 App、拍照，還會把時鐘撥到半夜確認通知真的出現（操作步驟在 `app/uitest/Screens.swift`，流程在 `.github/workflows/app-ios.yml`）。

第一版在 iPhone 的 Expo Go 上試過新增和倒數。還沒在 iPhone 上試過的：新外觀、置頂、每晚通知、廣告，以及真的購買和恢復購買。
