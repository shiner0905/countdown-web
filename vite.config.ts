import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 用相對路徑，放在網域根目錄或 GitHub Pages 的 /專案名稱/ 底下都能跑
  base: './',
  plugins: [
    react(),
    VitePWA({
      includeManifestIcons: false, // 圖示已經包含在下面的 globPatterns，不用再列一次
      registerType: 'prompt', // 有新版本時先問，見 src/ui/PwaNotice.tsx
      // 這份設定會變成 manifest.webmanifest，告訴手機「這個網頁可以當 App 裝」
      manifest: {
        name: '倒數日',
        short_name: '倒數日',
        description: '記下重要的日子，看還有幾天、過了幾天。',
        lang: 'zh-Hant-TW',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#c8201c',
        theme_color: '#c8201c',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // 這些檔案會在第一次打開時全部存進手機，之後沒網路也讀得到
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png}'] },
    }),
  ],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
