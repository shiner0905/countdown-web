#!/bin/bash
# 在 iPhone 模擬器打開 App，拍空白、有資料、深色模式三張。用法：app-screenshots.sh <App 路徑> <輸出資料夾>
set -euo pipefail
app=$1 out=$2 id=com.shiner0905.countdown
mkdir -p "$out"
device=$(xcrun simctl list devices available | grep -E 'iPhone 1[67]' | head -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl boot "$device"
xcrun simctl bootstatus "$device" -b > /dev/null
xcrun simctl install "$device" "$app"

# 縮小後也印在紀錄裡，不用下載檔案就看得到。中途失敗也會印。
print_images() {
  for image in "$out"/*.png; do
    [[ -e $image ]] || continue
    small="${image%.png}.jpg"
    sips -s format jpeg -s formatOptions 60 --resampleWidth 440 "$image" --out "$small" > /dev/null
    echo "=== $(basename "$small")"
    base64 -b 200 -i "$small"
    echo "=== end"
  done
}
trap print_images EXIT

shoot() {
  xcrun simctl launch "$device" $id
  sleep "${2:-25}" # 等測試廣告載入
  xcrun simctl io "$device" screenshot "$out/$1.png"
  # 還在執行才算過，一打開就當掉的話這裡會失敗
  # （先存進變數再找，直接接 grep -q 會讓前面的指令被中斷，誤判成失敗）
  running=$(xcrun simctl spawn "$device" launchctl list)
  [[ $running == *"$id"* ]] || { echo "$1：App 沒有在執行"; exit 1; }
  xcrun simctl terminate "$device" $id
}

shoot empty 40

# 直接把示範資料放進 App 的存檔（AsyncStorage 的格式）
store="$(xcrun simctl get_app_container "$device" $id data)/Library/Application Support/$id/RCTAsyncLocalStorage_V1"
mkdir -p "$store"
python3 - "$store/manifest.json" <<'PY'
import datetime, json, sys
day = lambda n: (datetime.date.today() + datetime.timedelta(n)).isoformat()
rows = [('全家去旅行', 36), ('開學', 48), ('結婚紀念日', -2000), ('搬進新家', -140), ('新年', 0 if day(0).endswith('01-01') else 12)]
events = [dict(id=str(i), title=t, date=day(n), repeatsYearly=t == '結婚紀念日') for i, (t, n) in enumerate(rows)]
json.dump({'countdown-app/events': json.dumps({'version': 1, 'events': events}, ensure_ascii=False)}, open(sys.argv[1], 'w'), ensure_ascii=False)
PY
shoot list
xcrun simctl ui "$device" appearance dark
shoot dark
