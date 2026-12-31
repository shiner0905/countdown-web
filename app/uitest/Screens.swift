import XCTest

/// 在模擬器裡像人一樣操作 App，一邊檢查一邊拍照。
/// 由 .github/scripts/app-screenshots.sh 執行，每個測試前會先放好示範資料。
final class Screens: XCTestCase {
  let app = XCUIApplication(bundleIdentifier: "com.shiner0905.countdown")
  let env = ProcessInfo.processInfo.environment

  override func setUp() {
    continueAfterFailure = false
    setAppearance("light")
    app.launchArguments = ["-AppleLanguages", "(zh-Hant-TW)", "-AppleLocale", "zh_TW"]
    app.launch()
    XCTAssert(app.staticTexts["倒數日"].waitForExistence(timeout: 30))
  }

  /// 換淺色或深色。在測試裡直接換沒有作用，所以寫成檔案，請外面的指令檔用 simctl 換。
  func setAppearance(_ mode: String) {
    let file = env["SHOTS"]! + "/appearance"
    try! mode.write(toFile: file, atomically: true, encoding: .utf8)
    for _ in 0..<60 where FileManager.default.fileExists(atPath: file) {
      Thread.sleep(forTimeInterval: 0.25)
    }
    XCTAssertFalse(FileManager.default.fileExists(atPath: file), "沒有換成 \(mode)")
    Thread.sleep(forTimeInterval: 1)
  }

  func shoot(_ name: String, wait: Double = 1.5) {
    Thread.sleep(forTimeInterval: wait)
    let file = URL(fileURLWithPath: env["SHOTS"]!).appendingPathComponent("\(name).png")
    try! XCUIScreen.main.screenshot().pngRepresentation.write(to: file)
  }

  /// 淺色和深色各拍一張
  func shootBoth(_ name: String, wait: Double = 1.5) {
    shoot("\(name)-light", wait: wait)
    setAppearance("dark")
    shoot("\(name)-dark")
    setAppearance("light")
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
    shootBoth("empty", wait: 20) // 等測試廣告載入

    tap("新增")
    let name = app.textFields["名稱"]
    XCTAssert(name.waitForExistence(timeout: 10))
    shoot("form-keyboard-light")
    XCTAssertFalse(app.buttons["儲存"].firstMatch.isEnabled, "名稱空白時不能存")
    name.tap()
    name.typeText("泰國旅行 2027")
    XCTAssertEqual(name.value as? String, "泰國旅行 2027")

    // 翻到 2027 年 2 月，選 2 號
    for _ in 0..<24 where !app.buttons["2027年2月，選年份和月份"].exists { tap("下個月") }
    tap("2027年2月2日 星期二")
    shootBoth("form")
    tap("儲存")

    let page = element(startingWith: "泰國旅行 2027，")
    XCTAssert(page.waitForExistence(timeout: 10))
    shootBoth("home")

    // 關掉再打開，資料還在
    app.terminate()
    app.launch()
    XCTAssert(page.waitForExistence(timeout: 30))

    page.tap()
    XCTAssert(app.staticTexts["修改倒數日"].waitForExistence(timeout: 10))
    shootBoth("edit")
    tap("2027年2月，選年份和月份")
    XCTAssert(app.pickerWheels.firstMatch.waitForExistence(timeout: 5))
    shootBoth("wheel")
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
    shoot("delete-light")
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
    XCTAssert(button.waitForExistence(timeout: 10), "沒有跳出通知的詢問")
    if let name { shoot(name) }
    button.tap()
    Thread.sleep(forTimeInterval: 2)
  }

  /// 把「開學」置頂，再打開每晚通知
  func testPinAndNotice() {
    element(startingWith: "開學，").tap()
    let pin = app.switches["置頂"].firstMatch
    XCTAssert(pin.waitForExistence(timeout: 10))
    app.swipeUp()
    pin.tap()
    shootBoth("options")
    tap("儲存")
    XCTAssert(element(startingWith: "置頂，開學，").waitForExistence(timeout: 10))
    shootBoth("pinned")
    turnOnNotice(answer: "Allow", shootAs: "ask-light")
    XCTAssertEqual(app.switches["每晚 12 點通知"].firstMatch.value as? String, "1")
    shootBoth("notice-on")
  }

  /// 不允許通知時，開關會彈回去並說明怎麼打開
  func testNoticeDenied() {
    turnOnNotice(answer: "Don")
    XCTAssert(app.buttons["打開設定"].waitForExistence(timeout: 5))
    XCTAssertEqual(app.switches["每晚 12 點通知"].firstMatch.value as? String, "0")
    app.swipeUp()
    shootBoth("denied")
  }

  /// 執行前時鐘已經調到半夜 12 點前幾分鐘：回到桌面，等通知真的出現
  func testMidnight() {
    turnOnNotice(answer: "Allow")
    XCUIDevice.shared.press(.home)
    let banner = springboard.descendants(matching: .any)
      .matching(NSPredicate(format: "label CONTAINS %@", "全家去旅行：還有")).firstMatch
    XCTAssert(banner.waitForExistence(timeout: 360), "通知沒有出現")
    print("通知內容：\(banner.label)")
    shoot("banner", wait: 0.3)
    Thread.sleep(forTimeInterval: 8)
    let top = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0))
    top.press(forDuration: 0.1, thenDragTo: top.withOffset(CGVector(dx: 0, dy: 700)))
    shoot("notification-center", wait: 2)
  }

  /// 已經放好資料的主畫面：上半和捲到最下面
  func testHome() {
    let name = env["NAME"]!
    shootBoth(name, wait: 12)
    app.swipeUp()
    app.swipeUp()
    shootBoth("\(name)-bottom")
  }
}
