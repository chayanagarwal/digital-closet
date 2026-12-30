import Foundation
import Vision
import CoreImage
import AppKit

struct OutputPayload: Encodable {
  let ok: Bool
  let reason: String?
  let coverage: Double
  let aspectRatio: Double
  let dominantHex: [String]
}

func emit(_ payload: OutputPayload) {
  let enc = JSONEncoder()
  if let data = try? enc.encode(payload), let str = String(data: data, encoding: .utf8) {
    print(str)
  }
}

func extractDominantHex(
  bytes: UnsafePointer<UInt8>,
  width: Int,
  height: Int,
  useAlpha: Bool
) -> [String] {
  var counts = [Int: (count: Int, rSum: Int, gSum: Int, bSum: Int)]()
  let strideStep = max(1, min(width, height) / 220)
  let xStart = useAlpha ? 0 : width / 4
  let xEnd = useAlpha ? width : (width * 3) / 4
  let yStart = useAlpha ? 0 : height / 4
  let yEnd = useAlpha ? height : (height * 3) / 4

  for y in stride(from: yStart, to: yEnd, by: strideStep) {
    for x in stride(from: xStart, to: xEnd, by: strideStep) {
      let off = (y * width + x) * 4
      let a = Int(bytes[off + 3])
      if useAlpha && a < 200 { continue }
      // Un-premultiply RGB when alpha < 255
      let r = a > 0 && a < 255 ? min(255, Int(bytes[off]) * 255 / a) : Int(bytes[off])
      let g = a > 0 && a < 255 ? min(255, Int(bytes[off + 1]) * 255 / a) : Int(bytes[off + 1])
      let b = a > 0 && a < 255 ? min(255, Int(bytes[off + 2]) * 255 / a) : Int(bytes[off + 2])
      let key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
      var entry = counts[key] ?? (0, 0, 0, 0)
      entry.count += 1
      entry.rSum += r
      entry.gSum += g
      entry.bSum += b
      counts[key] = entry
    }
  }

  let sorted = counts.values.sorted { $0.count > $1.count }
  var picked: [(r: Int, g: Int, b: Int)] = []
  for bucket in sorted {
    if bucket.count < 8 { break }
    let r = bucket.rSum / bucket.count
    let g = bucket.gSum / bucket.count
    let b = bucket.bSum / bucket.count
    let distinct = picked.allSatisfy { p in
      let dr = p.r - r
      let dg = p.g - g
      let db = p.b - b
      return (dr * dr + dg * dg + db * db) > (55 * 55)
    }
    if distinct {
      picked.append((r, g, b))
      if picked.count >= 2 { break }
    }
  }
  return picked.map { String(format: "#%02X%02X%02X", $0.r, $0.g, $0.b) }
}

func renderRgbaBytes(_ cg: CGImage) -> [UInt8]? {
  let w = cg.width
  let h = cg.height
  var bytes = [UInt8](repeating: 0, count: w * h * 4)
  guard let cs = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
  let ok = bytes.withUnsafeMutableBytes { raw -> Bool in
    guard let ptr = raw.baseAddress,
          let ctx = CGContext(
            data: ptr,
            width: w,
            height: h,
            bitsPerComponent: 8,
            bytesPerRow: w * 4,
            space: cs,
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
          )
    else { return false }
    ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
    return true
  }
  return ok ? bytes : nil
}

guard CommandLine.arguments.count == 3 else {
  fputs("usage: cutout <input> <output.png>\n", stderr)
  exit(2)
}
let inUrl = URL(fileURLWithPath: CommandLine.arguments[1])
let outUrl = URL(fileURLWithPath: CommandLine.arguments[2])

guard let rawCi = CIImage(contentsOf: inUrl, options: [.applyOrientationProperty: true]) else {
  emit(OutputPayload(ok: false, reason: "load_failed", coverage: 0, aspectRatio: 1, dominantHex: []))
  exit(0)
}
// Normalize origin to (0, 0) after EXIF orientation transform
let ciIn = rawCi.transformed(by: CGAffineTransform(translationX: -rawCi.extent.origin.x, y: -rawCi.extent.origin.y))
let ciCtx = CIContext()
let fallbackHex: [String] = {
  guard let origCg = ciCtx.createCGImage(ciIn, from: ciIn.extent),
        let origBytes = renderRgbaBytes(origCg) else { return [] }
  return origBytes.withUnsafeBufferPointer { buf in
    guard let base = buf.baseAddress else { return [] }
    return extractDominantHex(bytes: base, width: origCg.width, height: origCg.height, useAlpha: false)
  }
}()

let handler = VNImageRequestHandler(ciImage: ciIn, options: [:])
let req = VNGenerateForegroundInstanceMaskRequest()
do {
  try handler.perform([req])
  guard let obs = req.results?.first else {
    emit(OutputPayload(ok: false, reason: "no_subject", coverage: 0, aspectRatio: 1, dominantHex: fallbackHex))
    exit(0)
  }
  let maskBuf = try obs.generateScaledMaskForImage(forInstances: obs.allInstances, from: handler)
  let maskCi = CIImage(cvPixelBuffer: maskBuf)
  let masked = ciIn.applyingFilter("CIBlendWithMask", parameters: [
    kCIInputMaskImageKey: maskCi,
    kCIInputBackgroundImageKey: CIImage.empty()
  ])
  guard let cg = ciCtx.createCGImage(masked, from: ciIn.extent),
        let bytes = renderRgbaBytes(cg) else {
    emit(OutputPayload(ok: false, reason: "render_failed", coverage: 0, aspectRatio: 1, dominantHex: fallbackHex))
    exit(0)
  }

  let w = cg.width
  let h = cg.height
  var minX = w
  var minY = h
  var maxX = 0
  var maxY = 0
  var fgCount = 0

  for y in 0..<h {
    for x in 0..<w {
      let a = bytes[(y * w + x) * 4 + 3]
      if a >= 128 {
        fgCount += 1
        if x < minX { minX = x }
        if x > maxX { maxX = x }
        if y < minY { minY = y }
        if y > maxY { maxY = y }
      }
    }
  }

  let total = max(1, w * h)
  let coverage = Double(fgCount) / Double(total)
  let fgHex = bytes.withUnsafeBufferPointer { buf -> [String] in
    guard let base = buf.baseAddress else { return fallbackHex }
    let res = extractDominantHex(bytes: base, width: w, height: h, useAlpha: true)
    return res.isEmpty ? fallbackHex : res
  }

  if coverage < 0.012 || (maxX - minX) < 36 || (maxY - minY) < 36 {
    emit(OutputPayload(ok: false, reason: "too_small", coverage: coverage, aspectRatio: 1, dominantHex: fallbackHex))
    exit(0)
  }
  if coverage > 0.92 {
    emit(OutputPayload(ok: false, reason: "background_not_removed", coverage: coverage, aspectRatio: 1, dominantHex: fgHex))
    exit(0)
  }

  // Tight crop with 6px anti-alias safety margin
  let pad = 6
  let cropX = max(0, minX - pad)
  let cropY = max(0, minY - pad)
  let cropW = min(w - cropX, (maxX - minX + 1) + pad * 2)
  let cropH = min(h - cropY, (maxY - minY + 1) + pad * 2)
  let cropRect = CGRect(x: cropX, y: cropY, width: cropW, height: cropH)

  guard let cropped = cg.cropping(to: cropRect),
        let cs = CGColorSpace(name: CGColorSpace.sRGB) else {
    emit(OutputPayload(ok: false, reason: "crop_failed", coverage: coverage, aspectRatio: 1, dominantHex: fgHex))
    exit(0)
  }

  // Center-fit proportionally into a clean 640x640 transparent PNG (identical to studio cards)
  let canvasSize = 640
  let maxInner: CGFloat = 560
  let scale = min(maxInner / CGFloat(cropW), maxInner / CGFloat(cropH))
  let drawW = CGFloat(cropW) * scale
  let drawH = CGFloat(cropH) * scale
  let drawX = (CGFloat(canvasSize) - drawW) / 2.0
  let drawY = (CGFloat(canvasSize) - drawH) / 2.0

  guard let outCtx = CGContext(
    data: nil,
    width: canvasSize,
    height: canvasSize,
    bitsPerComponent: 8,
    bytesPerRow: 0,
    space: cs,
    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
  ) else {
    emit(OutputPayload(ok: false, reason: "canvas_failed", coverage: coverage, aspectRatio: 1, dominantHex: fgHex))
    exit(0)
  }
  outCtx.interpolationQuality = .high
  outCtx.clear(CGRect(x: 0, y: 0, width: canvasSize, height: canvasSize))
  outCtx.draw(cropped, in: CGRect(x: drawX, y: drawY, width: drawW, height: drawH))

  guard let normCg = outCtx.makeImage() else {
    emit(OutputPayload(ok: false, reason: "image_failed", coverage: coverage, aspectRatio: 1, dominantHex: fgHex))
    exit(0)
  }
  let rep = NSBitmapImageRep(cgImage: normCg)
  guard let png = rep.representation(using: .png, properties: [:]) else {
    emit(OutputPayload(ok: false, reason: "png_failed", coverage: coverage, aspectRatio: 1, dominantHex: fgHex))
    exit(0)
  }
  try png.write(to: outUrl)
  let aspect = Double(cropW) / Double(max(1, cropH))
  emit(OutputPayload(ok: true, reason: nil, coverage: coverage, aspectRatio: aspect, dominantHex: fgHex))
} catch {
  emit(OutputPayload(ok: false, reason: "vision_error", coverage: 0, aspectRatio: 1, dominantHex: fallbackHex))
  exit(0)
}
