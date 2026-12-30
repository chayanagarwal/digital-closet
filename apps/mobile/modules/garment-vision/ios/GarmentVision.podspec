Pod::Spec.new do |s|
  s.name           = 'GarmentVision'
  s.version        = '0.1.0'
  s.summary        = 'On-device garment cutout and dominant colour detection via Apple Vision'
  s.description    = 'Runs VNGenerateForegroundInstanceMaskRequest locally on iOS with zero server calls.'
  s.author         = 'Closet Edit'
  s.homepage       = 'https://github.com/chayanagarwal'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files   = '**/*.{h,m,mm,swift}'
end
