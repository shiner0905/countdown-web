#!/bin/bash
# 在 iPhone 模擬器打開 App，自動操作一遍（app/uitest/Screens.swift）並拍照。
# 用法：app-screenshots.sh <App 路徑> <輸出資料夾> <light|dark|sizes|denied|midnight>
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
  TEST_RUNNER_SHOTS="$out" TEST_RUNNER_NAME="${3:-}" TEST_RUNNER_MODE="$mode" xcodebuild test \
    -project "$uitest/build/Screens.xcodeproj" -scheme Screens \
    -destination "id=$1" -derivedDataPath "$uitest/build/data" \
    -only-testing:"Screens/Screens/$2" > "$out/log.txt" 2>&1 \
    || { grep '檢查：' "$out/log.txt" || true; grep -E 'error|failed|XCTAssert' "$out/log.txt" | head -30 || true; tail -60 "$out/log.txt"; return 1; }
  grep '檢查：' "$out/log.txt" || true
  echo "$2 ${3:-} 通過"
}

# 模擬器有時慢到逾時，只有這種失敗才再試一次。App 的行為不對就直接算失敗。
steady() {
  run "$@" || { grep -qi 'timed out' "$out/log.txt" && echo '模擬器逾時，再試一次' && run "$@"; }
}

boot() {
  xcrun simctl boot "$1"
  xcrun simctl bootstatus "$1" -b > /dev/null
  # 不要跳出鍵盤的滑行輸入教學，會擋住打字
  xcrun simctl spawn "$1" defaults write com.apple.keyboard.preferences DidShowContinuousPathIntroduction -bool true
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
import os
json.dump({'trace/mode': os.environ.get('TRACE_MODE', ''), 'countdown-app/events': json.dumps({'version': 1, 'events': events}, ensure_ascii=False)}, open(sys.argv[1], 'w'), ensure_ascii=False)
PY
}

list='[["全家去旅行",36,false],["開學",48,false],["結婚紀念日",-2000,true],["搬進新家",-140,false],["開始學游泳",-30,false]]'
long='[["等了好久終於要跟大學同學一起去北海道看雪吃螃蟹泡溫泉順便慶祝認識二十週年的旅行",0,false],["孩子滿三十歲的那一天",10775,false]]'
many='[["孩子滿三十歲的那一天要一起吃飯",10775,false]]'

create() { xcrun simctl create "$1" "com.apple.CoreSimulator.SimDeviceType.$1"; }

mode=light
case $3 in
  light | dark) # 最寬的 iPhone（440pt）：用淺色或深色完整操作一遍
    mode=$3
    large=$(xcrun simctl list devices available | grep 'Pro Max' | tail -1 | grep -oE '[0-9A-F-]{36}')
    boot "$large"
    xcrun simctl ui "$large" appearance "$mode"
    run "$large" testHome warmup || true
    run "$large" testAddEditDelete || {
      grep -qi 'timed out' "$out/log.txt" || exit 1
      echo '模擬器逾時，再試一次'
      seed "$large" '[]'
      run "$large" testAddEditDelete
    }
    seed "$large" "$list"
    steady "$large" testHome list
    steady "$large" testPinAndNotice
    seed "$large" "$long"
    steady "$large" testHome today
    ;;
  sizes) # 一般寬度（393pt）和最窄的 iPhone（375pt），再把系統文字放大
    medium=$(create iPhone-16)
    boot "$medium"
    seed "$medium" '[["爸媽結婚紀念日",365,false]]'
    steady "$medium" testHome medium
    seed "$medium" '[["小學畢業",1638,false]]'
    steady "$medium" testHome medium-4digits
    xcrun simctl shutdown "$medium"
    small=$(create iPhone-SE-3rd-generation)
    boot "$small"
    seed "$small" "$many"
    steady "$small" testHome small
    xcrun simctl ui "$small" content_size accessibility-medium
    seed "$small" "$list"
    steady "$small" testHome small-bigtext
    ;;
  trace-*)
    export TRACE_MODE=$(echo "$3" | cut -d- -f2)
    small=$(create iPhone-SE-3rd-generation)
    boot "$small"
    run "$small" testHome warmup || true
    for i in $(seq 1 22); do
      xcrun simctl uninstall "$small" $id
      xcrun simctl install "$small" "$app"
      seed "$small" "$many"
      echo "第 $i 次"
      run "$small" testTraceSwitch || true
      grep -E 'Synthesize|Tap ' "$out/log.txt" | head -4
      xcrun simctl spawn "$small" log show --last 70s --style compact --predicate 'eventMessage CONTAINS "診斷："' 2>/dev/null | cut -c12-200 || true
    done
    ;;
  denied) # 不允許通知：重裝三次從頭拒絕，再重開五次。偶爾才出現的問題要重複才抓得到，所以不重試
    small=$(create iPhone-SE-3rd-generation)
    boot "$small"
    run "$small" testHome warmup || true
    for _ in 1 2 3; do
      xcrun simctl uninstall "$small" $id
      xcrun simctl install "$small" "$app"
      seed "$small" "$many"
      steady "$small" testNoticeDenied
    done
    steady "$small" testNoticeDeniedAgain
    steady "$small" testTyping
    ;;
  midnight)
    # 每晚通知要等到半夜才看得到，所以把這台 Mac 換到正好是晚上 11 點多的時區，
    # 再把時鐘往前撥到 23:55，然後真的等到 12 點。這台 Mac 用完就丟，不用還原。
    [[ -n ${GITHUB_ACTIONS:-} ]] || { echo '只在 GitHub 上跑，不要動自己 Mac 的時鐘'; exit 1; }
    while (( 10#$(date +%M) >= 55 )); do sleep 10; done
    offset=$((23 - 10#$(date -u +%H)))
    (( offset <= 12 )) || offset=$((offset - 24))
    (( offset > 0 )) && zone="Etc/GMT-$offset" || zone="Etc/GMT+$((-offset))"
    sudo ln -sf "/var/db/timezone/zoneinfo/$zone" /etc/localtime
    sudo systemsetup -setusingnetworktime off > /dev/null 2>&1 || true
    medium=$(create iPhone-16)
    boot "$medium"
    seed "$medium" "$list"
    run "$medium" testHome warmup || true # 先編好測試、暖機，第一次開要好幾分鐘
    sudo date "$(date +%m%d)2355$(date +%Y).00"
    echo "Mac：$(date)　模擬器：$(xcrun simctl spawn "$medium" date)"
    # 不管結果如何，都看一下模擬器裡實際排了幾則
    trap 'print_images; grep -rao "midnight-20[0-9-]*" "$HOME/Library/Developer/CoreSimulator/Devices/$medium/data/Library/UserNotifications" 2> /dev/null | sed "s/.*midnight-/排程 /" | sort -u | sed -n "1,3p;\$p" || true' EXIT
    run "$medium" testMidnight
    ;;
esac
