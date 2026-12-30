# 倒數日

記下重要的日子，看還有幾天、過了幾天。

這個專案刻意分三階段做，用來體驗「網頁 → PWA → App」的開發方式：

| 階段 | 內容 | 狀態 |
| --- | --- | --- |
| 1. 網頁 | React + TypeScript，用 Vite 開發和打包 | 完成 |
| 2. PWA | 同一個網頁，加上 manifest 和 service worker，可以裝到主畫面、離線使用 | 完成，已在 iPhone 測過離線：<https://shiner0905.github.io/countdown-web/> |
| 3. App | React Native，用 Expo | 在 [app/](app/README.md)，第一版已在 iPhone 的 Expo Go 試過 |

## 在 Mac 上跑起來

需要 Node.js 22.12 以上（`node -v` 可以看版本）。

```sh
npm ci            # 照 package-lock.json 安裝套件，只要做一次
npm run dev       # 開發用，改程式碼畫面會馬上變
```

打開終端機印出來的網址就能用。其他指令：

```sh
npm run dev:phone # 同一個 Wi-Fi 的手機也能打開，看畫面用
npm test          # 跑測試
npm run build     # 檢查型別並打包到 dist/
npm run preview   # 打開打包好的版本，PWA 要在這裡或正式網址才看得到
```

用 `dev:phone` 在 iPhone 上只能看畫面，不能測離線。service worker 只在 https 網址或 Mac 自己的 localhost 才會啟動。

### 在 Mac 上測離線

1. 執行 `npm run build`，再執行 `npm run preview`，用 Chrome 打開印出來的網址。
2. 看到「已經存到這台裝置，沒網路也能打開」之後，回終端機按 Ctrl+C 停掉它。
3. 重新整理網頁，倒數日應該還在。

## 目前有的功能

這些是先幫你決定的預設，可以改：

- 新增、修改、刪除倒數日。刪除要按兩次。
- 每筆有名稱、日期，可以選每年重複。
- 離今天最近的一筆放大顯示，其他列在下面，過去的另外一區。
- 當天顯示「就是今天」，隔天才算過了 1 天。
- 2 月 29 日每年重複時，平年算 2 月 28 日。
- 過午夜會自己換日。
- 深色模式跟著系統走。
- 資料只存在這台裝置，沒有帳號，也不會同步。

還沒做：通知提醒、主畫面小工具、匯出備份、分類、排序選項、同步。

## 程式怎麼分

```
src/
  core/         日期計算和資料規則。不碰畫面，也不碰瀏覽器
    date.ts       差幾天、今天是哪天、每年重複的下一次
    events.ts     一筆倒數日的樣子、排序、檢查、存檔格式
  platform/     跟這台裝置打交道的部分
    eventStorage.ts  存在瀏覽器的 localStorage
  ui/           React 畫面
  App.tsx       把上面組起來
tests/          測試
public/         圖示
vite.config.ts  打包和 PWA 設定
app/            React Native 版，共用上面的 src/core
```

最重要的是 `core/` 和其他部分分開。做 App 時換掉 `ui/` 和 `platform/`，`core/` 可以留著。
`npm run typecheck` 會用 `tsconfig.core.json` 另外檢查 `core/`，裡面沒有瀏覽器的型別，不小心用到 `window` 就會報錯。

想讀程式碼的話，建議順序是 `core/date.ts` → `core/events.ts` → `ui/useEvents.ts` → `App.tsx`。

### 兩個日期的坑

- **不要用時間相減算天數。** 有夏令時間的地方，一天可能是 23 或 25 小時。這裡把日期存成 `'2027-02-05'` 這種字串，相減時都當成 UTC 零點，每天就固定一樣長。
- **「今天」不能用 `toISOString()` 取。** 它給的是 UTC 日期，在台灣早上八點以前會變成昨天。

## PWA 多了什麼

PWA 不是另一個程式，就是同一個網頁多兩樣東西。設定都在 `vite.config.ts`，由 vite-plugin-pwa 在打包時產生：

- **manifest.webmanifest**：告訴手機這個網頁的名字、圖示和顏色，打開時不要顯示網址列。
- **sw.js（service worker）**：裝在瀏覽器裡的小程式。第一次打開時把所有檔案存起來，之後先從手機讀，所以沒網路也能開。

因為檔案是先從手機讀，網站更新後使用者一開始看到的仍是舊版。`src/ui/PwaNotice.tsx` 會跳出「有新版本可以用了」，按更新才換。

## 放上網路

iPhone 要裝 PWA，需要一個 https 網址。

**建議用 GitHub Pages。** 免費、自動有 https，推上去就更新，部署設定也寫好了（`.github/workflows/deploy.yml`）。要注意免費方案只有公開的 repo 能用 Pages，所以程式碼任何人都看得到。倒數日的內容只在你的手機裡，不會跟著公開。

1. 在 GitHub 建立公開的 repo `countdown-web`，先不要加任何檔案。
2. 到 repo 的 **Settings → Pages**，把 **Source** 選成 **GitHub Actions**。
3. 在這個資料夾執行，把 `你的帳號` 換掉：

   ```sh
   git remote add origin https://github.com/你的帳號/countdown-web.git
   git push -u origin main
   ```

4. 到 **Actions** 等部署變成綠色勾勾，裡面會有網址。

不想公開程式碼的話，Cloudflare Pages 和 Netlify 這類服務可以接私人 repo，打包指令填 `npm run build`，輸出資料夾填 `dist`。

### 裝到 iPhone

1. 用 Safari 打開網址，按**分享**，選**加入主畫面**。
2. 從主畫面的圖示打開，連著網路等到出現「已經存到這台裝置」。
3. 開飛航模式，從主畫面再打開一次，確認能用。

**先加到主畫面，再開始輸入倒數日。** iPhone 把主畫面版和 Safari 的資料分開放，在 Safari 裡輸入的不會帶過去。

## 測試範圍

- `tests/date.test.ts`：今天、過去、跨年、月底、閏日、時區、午夜、夏令時間。
- `tests/events.test.ts`：排序、檢查輸入、存檔格式。
- `tests/app.test.tsx`：在模擬的瀏覽器裡操作畫面，包括重新整理後資料還在、開著過午夜、存檔失敗。

上線後在真的瀏覽器試過新增和重新打開，也在 iPhone 上試過離線使用。

`npm audit` 會列出 4 個中等風險，都來自打包 PWA 時用的 workbox-build，不會進到網頁裡。它建議的 `npm audit fix --force` 會把 vite-plugin-pwa 降版，先不要執行。
