import XCTest

/// 在模擬器裡像人一樣操作 App，一邊檢查一邊拍照。
/// 由 .github/scripts/app-screenshots.sh 執行，每個測試前會先放好示範資料。
final class Screens: XCTestCase {
  let app = XCUIApplication(bundleIdentifier: "com.shiner0905.countdown")
  let env = ProcessInfo.processInfo.environment

  override func setUp() {
    continueAfterFailure = false
    XCUIDevice.shared.appearance = .light
    app.launch()
    XCTAssert(app.staticTexts["倒數日"].waitForExistence(timeout: 30))
  }

  func shoot(_ name: String, wait: Double = 1.5) {
    Thread.sleep(forTimeInterval: wait)
    let file = URL(fileURLWithPath: env["SHOTS"]!).appendingPathComponent("\(name).png")
    try! XCUIScreen.main.screenshot().pngRepresentation.write(to: file)
  }

  /// 淺色和深色各拍一張
  func shootBoth(_ name: String, wait: Double = 1.5) {
    shoot("\(name)-light", wait: wait)
    XCUIDevice.shared.appearance = .dark
    shoot("\(name)-dark", wait: 2.5)
    XCUIDevice.shared.appearance = .light
    Thread.sleep(forTimeInterval: 1.5)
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
    tap("儲存")
    XCTAssert(app.staticTexts["請輸入名稱"].waitForExistence(timeout: 5))
    shoot("form-error-light")
    name.tap()
    name.typeText("泰國旅行 2027")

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

  /// 已經放好資料的主畫面：上半和捲到最下面
  func testHome() {
    let name = env["NAME"]!
    shootBoth(name, wait: 12)
    app.swipeUp()
    app.swipeUp()
    shootBoth("\(name)-bottom")
  }
}
