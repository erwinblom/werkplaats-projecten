import Foundation
let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent()
let source = root.appendingPathComponent("assets/projecten.png")
try Data(contentsOf: source).write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
