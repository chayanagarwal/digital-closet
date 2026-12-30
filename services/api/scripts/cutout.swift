import Foundation
import Vision
import CoreImage
import AppKit

guard CommandLine.arguments.count == 3 else {
  fputs("usage: cutout <input> <output.png>\n", stderr)
  exit(2)
}
let inUrl = URL(fileURLWithPath: CommandLine.arguments[1])
let outUrl = URL(fileURLWithPath: CommandLine.arguments[2])

guard let ciIn = CIImage(contentsOf: inUrl) else {
  fputs("failed to load input image\n", stderr)
  exit(1)
}
let handler = VNImageRequestHandler(ciImage: ciIn, options: [:])
let req = VNGenerateForegroundInstanceMaskRequest()
do {
  try handler.perform([req])
  guard let obs = req.results?.first else {
    fputs("no foreground subject detected\n", stderr)
    exit(1)
  }
  let maskBuf = try obs.generateScaledMaskForImage(forInstances: obs.allInstances, from: handler)
  let maskCi = CIImage(cvPixelBuffer: maskBuf)
  let ctx = CIContext()
  let masked = ciIn.applyingFilter("CIBlendWithMask", parameters: [
    kCIInputMaskImageKey: maskCi,
    kCIInputBackgroundImageKey: CIImage.empty()
  ])
  guard let cg = ctx.createCGImage(masked, from: ciIn.extent) else { exit(1) }
  let rep = NSBitmapImageRep(cgImage: cg)
  guard let png = rep.representation(using: .png, properties: [:]) else { exit(1) }
  try png.write(to: outUrl)
  print("OK")
} catch {
  fputs("error: \(error)\n", stderr)
  exit(1)
}
