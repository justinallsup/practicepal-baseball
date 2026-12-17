Pod::Spec.new do |s|
  s.name = 'PracticePalStoreKit'
  s.version = '1.0.0'
  s.summary = 'PracticePal verified StoreKit 2 subscriptions'
  s.description = 'Local Expo module for Apple subscription entitlements.'
  s.license = { :type => 'Proprietary' }
  s.author = 'PracticePal'
  s.homepage = 'https://baseballpracticepal.com'
  s.platforms = { :ios => '15.1' }
  s.source = { :git => 'https://github.com/justinallsup/practicepal-baseball.git' }
  s.static_framework = true
  s.swift_version = '5.9'
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'StoreKit'
  s.source_files = '**/*.{h,m,swift}'
end
