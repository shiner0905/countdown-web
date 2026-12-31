# 產生一個只有畫面測試的 Xcode 專案。xcodeproj 是 CocoaPods 內附的，不用另外裝。
require 'xcodeproj'
Dir.chdir(__dir__)
project = Xcodeproj::Project.new('build/Screens.xcodeproj')
target = project.new_target(:ui_test_bundle, 'Screens', :ios, '16.4', nil, :swift)
target.add_file_references([project.new_file(File.expand_path('Screens.swift'))])
target.build_configurations.each do |config|
  config.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.shiner0905.countdown.screens',
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'SWIFT_VERSION' => '5.0',
    'CODE_SIGN_IDENTITY' => '-',
  )
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.add_test_target(target)
scheme.save_as(project.path, 'Screens', true)
