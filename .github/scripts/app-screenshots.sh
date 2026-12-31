#!/bin/bash
# 在 iPhone 模擬器打開 App，自動操作一遍（app/uitest/Screens.swift），淺色和深色都拍照。
# 用法：app-screenshots.sh <App 路徑> <輸出資料夾>
set -euo pipefail
mkdir -p "$2"
app=$(cd "$1" && pwd) out=$(cd "$2" && pwd)
id=com.shiner0905.countdown
uitest=$(cd "$(dirname "$0")/../../app/uitest" && pwd)

# 縮小後也印在紀錄裡，不用下載檔案就看得到。中途失敗也會印。
print_images() {
  for image in "$out"/*.png; do
    [[ -e $image ]] || continue
    small="${image%.png}.jpg"
    sips -s format jpeg -s formatOptions 60 --resampleWidth 620 "$image" --out "$small" > /dev/null
    echo "=== $(basename "$small")"
    base64 -b 200 -i "$small"
    echo "=== end"
  done
}
trap print_images EXIT

ruby "$uitest/make-project.rb"

# 用一支模擬器跑一個測試。用法：run <模擬器> <測試> [圖檔名稱]
run() {
  TEST_RUNNER_SHOTS="$out" TEST_RUNNER_NAME="${3:-}" xcodebuild test \
    -project "$uitest/build/Screens.xcodeproj" -scheme Screens \
    -destination "id=$1" -derivedDataPath "$uitest/build/data" \
    -only-testing:"Screens/Screens/$2" > "$out/log.txt" 2>&1 \
    || { grep -E 'error|failed|XCTAssert' "$out/log.txt" | head -30; tail -30 "$out/log.txt"; exit 1; }
  echo "$2 ${3:-} 通過"
}

boot() {
  xcrun simctl boot "$1"
  xcrun simctl bootstatus "$1" -b > /dev/null
  xcrun simctl install "$1" "$app"
}

# 直接把示範資料放進 App 的存檔（AsyncStorage 的格式）。用法：seed <模擬器> '[["名稱", 幾天後, 每年重複], …]'
seed() {
  xcrun simctl terminate "$1" $id 2> /dev/null || true
  local store
  store="$(xcrun simctl get_app_container "$1" $id data)/Library/Application Support/$id/RCTAsyncLocalStorage_V1"
  mkdir -p "$store"
  python3 - "$store/manifest.json" "$2" <<'PY'
import datetime, json, sys
day = lambda n: (datetime.date.today() + datetime.timedelta(n)).isoformat()
events = [dict(id=str(i), title=t, date=day(n), repeatsYearly=y) for i, (t, n, y) in enumerate(json.loads(sys.argv[2]))]
json.dump({'countdown-app/events': json.dumps({'version': 1, 'events': events}, ensure_ascii=False)}, open(sys.argv[1], 'w'), ensure_ascii=False)
PY
}

list='[["全家去旅行",36,false],["開學",48,false],["結婚紀念日",-2000,true],["搬進新家",-140,false],["開始學游泳",-30,false]]'
long='[["等了好久終於要跟大學同學一起去北海道看雪吃螃蟹泡溫泉順便慶祝認識二十週年的旅行",0,false],["孩子滿三十歲的那一天",10775,false]]'
many='[["孩子滿三十歲的那一天要一起吃飯",10775,false]]'

large=$(xcrun simctl list devices available | grep 'Pro Max' | tail -1 | grep -oE '[0-9A-F-]{36}')
boot "$large"
run "$large" testAddEditDelete
seed "$large" "$list"; run "$large" testHome list
seed "$large" "$long"; run "$large" testHome today
xcrun simctl shutdown "$large"

# 一般寬度的 iPhone（393pt）
medium=$(xcrun simctl create medium com.apple.CoreSimulator.SimDeviceType.iPhone-16)
boot "$medium"
seed "$medium" "$many"; run "$medium" testHome medium
xcrun simctl shutdown "$medium"

# 最窄的 iPhone，再把系統文字放大
small=$(xcrun simctl create small com.apple.CoreSimulator.SimDeviceType.iPhone-SE-3rd-generation)
boot "$small"
seed "$small" "$many"; run "$small" testHome small
xcrun simctl ui "$small" content_size accessibility-medium
seed "$small" "$list"; run "$small" testHome small-bigtext
