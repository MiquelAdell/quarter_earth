// swift scan.swift FOLDER: prints the name of each PNG file and the text of its QR code.
import CoreImage
import Foundation

let folder = URL(fileURLWithPath: CommandLine.arguments[1])
let files = try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
let detector = CIDetector(ofType: CIDetectorTypeQRCode, context: nil, options: nil)!
for file in files.filter({ $0.pathExtension == "png" }).sorted(by: { $0.path < $1.path }) {
  let found = detector.features(in: CIImage(contentsOf: file)!).compactMap { ($0 as? CIQRCodeFeature)?.messageString }
  print(file.deletingPathExtension().lastPathComponent, found.first ?? "UNREADABLE")
}
