# 第三階段：做成 App

**已經選了 React Native，搭配 Expo。** 第一版在 [app/](../app/README.md)。下面是當初的比較，Flutter 的步驟留著對照。

實際做的時候，步驟 2 沒有複製 `src/core`，而是讓 App 直接讀同一份。

## 哪些能沿用

| | React Native | Flutter | Capacitor（對照） |
| --- | --- | --- | --- |
| 語言 | TypeScript，跟現在一樣 | Dart，新的語言 | 跟現在一樣 |
| `src/core` 日期和資料規則 | 直接搬 | 用 Dart 重寫 | 直接用 |
| `tests/` 的日期和資料測試 | 直接搬 | 重寫，題目和答案可以照抄 | 直接用 |
| `src/ui` 畫面 | 重做 | 重做 | 直接用 |
| 存檔 | 換一個檔案 | 重寫 | 可以先不動 |
| 畫面是什麼 | iOS 原生元件 | Flutter 自己畫 | 包在 App 裡的網頁 |
| 主畫面小工具 | Expo 有 expo-widgets，用 TypeScript 寫 | 要另外用 SwiftUI 寫 | 要另外用 SwiftUI 寫 |

**兩邊的畫面都不能直接搬。** React Native 雖然也叫 React，但沒有 `<div>`、`<button>`、`<dialog>`，也沒有 CSS 檔案，要改用 `<View>`、`<Text>`、`<Pressable>` 和它自己的樣式寫法。能帶過去的是寫元件和 hook 的方式。

已經試過的：把 `src/core` 原封不動複製到新的 Expo SDK 58 專案，型別檢查通過，也能打包成 iOS 用的程式檔。還沒有在 iPhone 或模擬器上執行。

## 怎麼選

- **選 React Native**：想看到「同一套邏輯，從網頁一路用到 App」。這最接近這個專案的目的。
- **選 Flutter**：主要想學新東西，不在意重寫。`core/` 不大，重寫一次可以好好比較兩種語言。
- **Capacitor**：最省事，網頁直接變成 App。但你想試的是 Flutter 或 React Native，所以只當對照。純粹把網站包起來的 App，上架 App Store 時也比較可能被認為功能不足而退件。

## React Native 的步驟

1. 建立新專案，放在這個資料夾旁邊：

   ```sh
   npx create-expo-app@latest countdown-app --template blank-typescript
   ```

2. 把 `src/core` 複製過去，再把 `tests/date.test.ts` 和 `tests/events.test.ts` 帶過去，先確認測試通過。
3. 重寫 `platform/eventStorage.ts`。網頁的 localStorage 是馬上讀到，AsyncStorage 要等一下才讀到，所以 `useEvents` 要多一個「讀取中」的狀態。
4. 重做畫面：日曆紙 → 清單（`FlatList`）→ 新增和修改表單（`Modal` 加日期選擇器）。
5. 用 Expo Go 在 iPhone 上邊改邊看。要加小工具時，Expo Go 不支援，得改成自己編譯的開發版，這時才會用到 Xcode。
6. 加一個網頁做不好的功能，例如到期通知或主畫面小工具，這樣才看得出做成 App 的差別。

## Flutter 的步驟

1. 安裝 Flutter SDK，執行 `flutter doctor` 補齊缺的東西，再執行 `flutter create countdown_app`。
2. 把 `date.ts` 和 `events.ts` 改寫成 Dart，測試的題目和答案照抄，兩邊都要通過。Dart 的 `DateTime` 一樣有夏令時間的坑，相減前要用 `DateTime.utc()`。
3. 用 shared_preferences 存檔，JSON 格式維持不變。
4. 用 widget 重做畫面，在模擬器或接線的 iPhone 上看。

## 資料不會自動搬過去

PWA 裡的倒數日存在瀏覽器裡，新的 App 讀不到。如果到時候已經有不少資料，先在網頁版加一個匯出功能。`serializeEvents` 和 `parseEvents` 已經把格式定好，兩邊可以共用。

## 參考

- [Expo：從網頁到原生](https://expo.dev/blog/from-web-to-native-with-react)
- [Expo：expo-widgets](https://docs.expo.dev/versions/latest/sdk/widgets/)
- [Flutter：給 React Native 開發者](https://docs.flutter.dev/flutter-for/react-native-devs)
- [Google：在 Flutter App 加主畫面小工具](https://codelabs.developers.google.com/flutter-home-screen-widgets)
- [Capacitor：加到現有網頁](https://capacitorjs.com/docs/getting-started)
