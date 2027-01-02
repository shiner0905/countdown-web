import XCTest

/// 在模擬器裡像人一樣操作 App，一邊檢查一邊拍照。
/// 由 .github/scripts/app-screenshots.sh 執行，每個測試前會先放好示範資料。
final class Screens: XCTestCase {
  let app = XCUIApplication(bundleIdentifier: "com.shiner0905.countdown")
  let env = ProcessInfo.processInfo.environment

  override func setUp() {
    continueAfterFailure = false
    app.launchArguments = ["-AppleLanguages", "(zh-Hant-TW)", "-AppleLocale", "zh_TW"]
    app.launch()
    XCTAssert(app.staticTexts["倒數日"].waitForExistence(timeout: 30))
  }

  func shoot(_ name: String, wait: Double = 1.5) {
    Thread.sleep(forTimeInterval: wait)
    let file = URL(fileURLWithPath: env["SHOTS"]!).appendingPathComponent("\(name)-\(env["MODE"]!).png")
    try! XCUIScreen.main.screenshot().pngRepresentation.write(to: file)
  }

  func element(startingWith text: String) -> XCUIElement {
    app.descendants(matching: .any)
      .matching(NSPredicate(format: "label BEGINSWITH %@", text)).firstMatch
  }

  func tap(_ label: String) {
    let button = app.buttons[label].firstMatch
    XCTAssert(button.waitForExistence(timeout: 10), "找不到「\(label)」")
    button.tap()
  }

  /// 新增、修改、關掉重開、刪除，從頭走一次
  func testAddEditDelete() {
    shoot("empty", wait: 20) // 等測試廣告載入

    tap("新增")
    let name = app.textFields["名稱"]
    XCTAssert(name.waitForExistence(timeout: 10))
    shoot("form-keyboard")
    XCTAssertFalse(app.buttons["儲存"].firstMatch.isEnabled, "名稱空白時不能存")
    name.tap()
    name.typeText("泰國旅行 2027")
    XCTAssertEqual(name.value as? String, "泰國旅行 2027")

    // 翻到 2027 年 2 月，選 2 號
    for _ in 0..<24 where !app.buttons["2027年2月，選年份和月份"].exists { tap("下個月") }
    tap("2027年2月2日 星期二")
    shoot("form")
    tap("儲存")

    let page = element(startingWith: "泰國旅行 2027，")
    XCTAssert(page.waitForExistence(timeout: 10))
    shoot("home")

    // 關掉再打開，資料還在
    app.terminate()
    app.launch()
    XCTAssert(page.waitForExistence(timeout: 30))

    page.tap()
    XCTAssert(app.staticTexts["修改倒數日"].waitForExistence(timeout: 10))
    shoot("edit")
    tap("2027年2月，選年份和月份")
    XCTAssert(app.pickerWheels.firstMatch.waitForExistence(timeout: 5))
    shoot("wheel")
    app.pickerWheels.element(boundBy: 0).adjust(toPickerWheelValue: "2028年")
    tap("2028年2月，回到月曆")
    let yearly = app.switches["每年重複"].firstMatch
    if !yearly.isHittable { app.swipeUp() }
    yearly.tap()
    tap("儲存")
    XCTAssert(element(startingWith: "泰國旅行 2027，").waitForExistence(timeout: 10))
    XCTAssert(page.label.hasSuffix("，每年"), page.label)

    page.tap()
    if !app.buttons["刪除"].firstMatch.isHittable { app.swipeUp() }
    tap("刪除")
    let alert = app.alerts.firstMatch
    XCTAssert(alert.waitForExistence(timeout: 5))
    shoot("delete")
    alert.buttons["刪除"].tap()
    XCTAssert(element(startingWith: "在等哪一天").waitForExistence(timeout: 10))
  }

  let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")

  /// 打開每晚通知，回答系統的詢問。answer 是按鈕開頭的字。
  func turnOnNotice(answer: String, shootAs name: String? = nil) {
    let notice = app.switches["每晚 12 點通知"].firstMatch
    for _ in 0..<5 where !notice.isHittable { app.swipeUp() }
    notice.tap()
    let button = springboard.alerts.firstMatch.buttons
      .matching(NSPredicate(format: "label BEGINSWITH %@", answer)).firstMatch
    // 系統只會問一次，答過就不再跳
    if button.waitForExistence(timeout: 10) {
      if let name { shoot(name) }
      button.tap()
    }
    Thread.sleep(forTimeInterval: 2)
  }

  /// 把「開學」置頂，再打開每晚通知
  func testPinAndNotice() {
    element(startingWith: "開學，").tap()
    let pin = app.switches["置頂"].firstMatch
    XCTAssert(pin.waitForExistence(timeout: 10))
    app.swipeUp()
    pin.tap()
    shoot("options")
    tap("儲存")
    XCTAssert(element(startingWith: "置頂，開學，").waitForExistence(timeout: 10))
    shoot("pinned")
    turnOnNotice(answer: "Allow", shootAs: "ask")
    XCTAssertEqual(app.switches["每晚 12 點通知"].firstMatch.value as? String, "1")
    shoot("notice-on")
  }

  /// 不允許通知時，開關會彈回去並說明怎麼打開
  func testNoticeDenied() {
    turnOnNotice(answer: "Don")
    checkDeniedExplained()
    app.swipeUp()
    shoot("denied")
  }

  /// 已經拒絕過，系統不會再問，每次按開關都還是要出現說明
  func testNoticeDeniedAgain() {
    for _ in 1...5 {
      app.terminate()
      app.launch()
      XCTAssert(app.staticTexts["倒數日"].waitForExistence(timeout: 30))
      turnOnNotice(answer: "Don")
      checkDeniedExplained()
    }
  }

  func checkDeniedExplained() {
    let explained = app.buttons["打開設定"].waitForExistence(timeout: 15)
    if !explained { shoot("denied-missing") }
    XCTAssert(explained, "沒有說明怎麼打開通知")
    XCTAssertEqual(app.switches["每晚 12 點通知"].firstMatch.value as? String, "0")
  }

  /// 執行前時鐘已經調到半夜 12 點前幾分鐘：回到桌面，等通知真的出現
  func testMidnight() {
    turnOnNotice(answer: "Allow")
    XCTAssertEqual(app.switches["每晚 12 點通知"].firstMatch.value as? String, "1")
    shoot("before-midnight")
    XCUIDevice.shared.press(.home)
    let midnight = Calendar.current.startOfDay(for: Date().addingTimeInterval(86400))
    print("通知檢查：現在 \(Date())，時區 \(TimeZone.current.identifier)，等到 \(midnight)")
    XCTAssertLessThan(midnight.timeIntervalSinceNow, 600, "時鐘沒有調好")
    // 橫幅只停幾秒，所以時間一到就連拍
    Thread.sleep(until: midnight.addingTimeInterval(1))
    for i in 1...4 { shoot("banner\(i)", wait: 0.8) }
    Thread.sleep(forTimeInterval: 8)
    let top = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0))
    top.press(forDuration: 0.1, thenDragTo: top.withOffset(CGVector(dx: 0, dy: 700)))
    shoot("notification-center", wait: 2)
    let notice = springboard.descendants(matching: .any)
      .matching(NSPredicate(format: "label CONTAINS %@", "全家去旅行：還有")).firstMatch
    XCTAssert(notice.waitForExistence(timeout: 20), "通知沒有出現")
    print("通知檢查：\(notice.label)")
  }

  /// 診斷：同樣的字打進 App 和系統的「設定」，看是誰掉字
  func testDiagnoseTyping() {
    let text = "泰國旅行 2027"
    tap("新增")
    let name = app.textFields["名稱"]
    XCTAssert(name.waitForExistence(timeout: 10))
    for i in 1...6 {
      name.tap()
      name.typeText(text)
      Thread.sleep(forTimeInterval: 1)
      print("診斷：App 第\(i)次「\(name.value as? String ?? "")」")
      if app.buttons["清除名稱"].exists { app.buttons["清除名稱"].tap() }
    }
    let settings = XCUIApplication(bundleIdentifier: "com.apple.Preferences")
    settings.launchArguments = app.launchArguments
    settings.launch()
    var field = settings.searchFields.firstMatch
    if !field.waitForExistence(timeout: 5) { settings.swipeDown(); field = settings.searchFields.firstMatch }
    for i in 1...6 {
      field.tap()
      field.typeText(text)
      Thread.sleep(forTimeInterval: 1)
      print("診斷：設定 第\(i)次「\(field.value as? String ?? "")」")
      let clear = field.buttons.firstMatch
      if clear.exists { clear.tap() }
    }
  }

  /// 診斷：每次按開關後發生了什麼
  func testDiagnoseSwitch() {
    for i in 1...4 {
      let notice = app.switches["每晚 12 點通知"].firstMatch
      for _ in 0..<5 where !notice.isHittable { app.swipeUp() }
      print("診斷：第\(i)次，按之前 \(notice.frame)")
      notice.tap()
      let asked = springboard.alerts.firstMatch.waitForExistence(timeout: 8)
      if asked { springboard.alerts.firstMatch.buttons.element(boundBy: 0).tap() }
      let explained = app.buttons["打開設定"].waitForExistence(timeout: 8)
      print("診斷：第\(i)次，詢問 \(asked)，說明 \(explained)，按之後 \(notice.frame)，App 狀態 \(app.state.rawValue)")
      if !explained { shoot("switch-\(i)") }
      app.terminate()
      app.launch()
      _ = app.staticTexts["倒數日"].waitForExistence(timeout: 30)
    }
  }

  /// 已經放好資料的主畫面：上半和捲到最下面
  func testHome() {
    let name = env["NAME"]!
    shoot(name, wait: 12)
    app.swipeUp()
    app.swipeUp()
    shoot("\(name)-bottom")
  }
}
