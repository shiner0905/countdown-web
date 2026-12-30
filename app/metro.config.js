// Metro 是 React Native 的打包工具，角色跟網頁版的 Vite 一樣。
// 它預設只看 app/ 裡面的檔案，這裡讓它也能讀網頁版的 src/core，兩邊就共用同一份日期計算。
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...config.watchFolders, path.resolve(__dirname, '../src/core')];
// 套件一律從 app/node_modules 拿，不要拿到網頁版裝的那一份
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];

module.exports = config;
