require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name            = "RepackDevice"
  s.version         = package["version"]
  s.summary         = package["description"]
  s.description     = package["description"]
  s.homepage        = "https://example.com/demo-repack"
  s.license         = { :type => "MIT" }
  s.authors         = { "demo" => "demo@local" }
  s.platforms       = { :ios => min_ios_version_supported }
  s.source          = { :git => "https://example.com/demo-repack.git", :tag => "#{s.version}" }

  s.source_files    = "ios/**/*.{h,m,mm,cpp,swift}"

  # Configura dependencias de la New Architecture y enlaza el código generado
  # por Codegen para este módulo. Imprescindible en TurboModules.
  install_modules_dependencies(s)
end
