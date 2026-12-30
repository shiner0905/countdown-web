/**
 * 廣告和買斷的設定。上架前要換的東西都在這裡，另外還有 app.json 裡的 iosAppId
 * （AdMob 的 App ID，中間是 ~ 的那個，現在也是 Google 公開的測試 ID）。
 */

/** Google 公開的測試用橫幅，不會有收入，點了也不會違規。上架前換成自己的（中間是 / 的那個）。 */
export const BANNER_UNIT_ID = 'ca-app-pub-3940256099942544/2934735716';

/** 要跟 App Store Connect 裡「非消耗型」商品的 ID 一模一樣。 */
export const REMOVE_ADS_PRODUCT_ID = 'com.shiner0905.countdown.removeads';

/** 隱私權說明的網址。Apple 規定 App 裡面也要找得到，上架前要填。 */
export const PRIVACY_POLICY_URL: string | null = null;
