import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * 註冊 service worker，並在兩個時機提醒使用者：
 * 1. 檔案都存進手機了，之後沒網路也能開。
 * 2. 網站有新版本。讓使用者自己按更新，才不會打字打到一半被重新整理。
 */
export function PwaNotice() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!offlineReady && !needRefresh) return null;

  return (
    <div className="toast" role="status">
      <span>{needRefresh ? '有新版本可以用了' : '已經存到這台裝置，沒網路也能打開'}</span>
      {needRefresh && <button onClick={() => updateServiceWorker(true)}>更新</button>}
      <button
        onClick={() => {
          setOfflineReady(false);
          setNeedRefresh(false);
        }}
      >
        關閉
      </button>
    </div>
  );
}
