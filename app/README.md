# 倒數日 App

網頁版的 React Native 版本，用 [Expo](https://docs.expo.dev) SDK 58。目前只做 iPhone。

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
| 選日期 | `<input type="date">` | iPhone 內建的日期選擇器 |
| 刪除確認 | 按兩次 | iPhone 內建的確認視窗 |
| 換日 | visibilitychange | AppState |
| 打包 | Vite | Metro，設定在 `metro.config.js` |

想讀程式碼的話，建議順序是 `src/platform/eventStorage.ts` → `src/ui/useEvents.ts` → `App.tsx`，再對照網頁版同名的檔案。

網頁版裡的倒數日不會自動搬過來。

## 測試範圍

`tests/app.test.tsx` 在電腦上模擬操作：新增、修改、刪除、存檔、讀檔失敗、過午夜、從背景回來。日期計算的測試在網頁版的 `tests/`。

還沒在真的 iPhone 上驗證的：實際畫面、日期選擇器、鍵盤、往下滑關閉表單。
