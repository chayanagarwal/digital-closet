import ExpoModulesCore
import CoreImage
import UIKit
import Vision

public class GarmentVisionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GarmentVision")

    AsyncFunction("processGarment") { (inputUri: String, outputUri: String) -> [String: Any] in
      return self.runProcessGarment(inputUri: inputUri, outputUri: outputUri)
    }
  }

  private func toFileURL(_ uriOrPath: String) -> URL {
    if uriOrPath.hasPrefix("file://"), let url = URL(string: uriOrPath) {
      return url
    }
    return URL(fileURLWithPath: uriOrPath)
  }

  private func runProcessGarment(inputUri: String, outputUri: String) -> [String: Any] {
    let inUrl = toFileURL(inputUri)
    let outUrl = toFileURL(outputUri)

    guard let rawCi = CIImage(contentsOf: inUrl, options: [.applyOrientationProperty: true]) else {
      return ["ok": false, "quality": "unavailable", "coverage": 0.0, "dominantHex": [String]()]
    }
    let ciIn = rawCi.transformed(
      by: CGAffineTransform(translationX: -rawCi.extent.origin.x, y: -rawCi.extent.origin.y)
    )
    let ciCtx = CIContext()
    let fallbackHex: [String] = {
      guard let origCg = ciCtx.createCGImage(ciIn, from: ciIn.extent),
            let origBytes = renderRgbaBytes(origCg) else { return [] }
      return origBytes.withUnsafeBufferPointer { buf in
        guard let base = buf.baseAddress else { return [] }
        return extractDominantHex(bytes: base, width: origCg.width, height: origCg.height, useAlpha: false)
      }
    }()

    guard #available(iOS 17.0, *) else {
      return ["ok": false, "quality": "unavailable", "coverage": 0.0, "dominantHex": fallbackHex]
    }

    let handler = VNImageRequestHandler(ciImage: ciIn, options: [:])
    let req = VNGenerateForegroundInstanceMaskRequest()
    do {
      try handler.perform([req])
      guard let obs = req.results?.first else {
        return ["ok": false, "quality": "skipped_tiny", "coverage": 0.0, "dominantHex": fallbackHex]
      }
      let maskBuf = try obs.generateScaledMaskForImage(forInstances: obs.allInstances, from: handler)
      let maskCi = CIImage(cvPixelBuffer: maskBuf)
      let masked = ciIn.applyingFilter("CIBlendWithMask", parameters: [
        kCIInputMaskImageKey: maskCi,
        kCIInputBackgroundImageKey: CIImage.empty()
      ])
      guard let cg = ciCtx.createCGImage(masked, from: ciIn.extent),
            let bytes = renderRgbaBytes(cg) else {
        return ["ok": false, "quality": "unavailable", "coverage": 0.0, "dominantHex": fallbackHex]
      }

      let w = cg.width
      let h = cg.height
      var minX = w, minY = h, maxX = 0, maxY = 0, fgCount = 0
      for y in 0..<h {
        for x in 0..<w {
          if bytes[(y * w + x) * 4 + 3] >= 128 {
            fgCount += 1
            if x < minX { minX = x }
            if x > maxX { maxX = x }
            if y < minY { minY = y }
            if y > maxY { maxY = y }
          }
        }
      }

      let coverage = Double(fgCount) / Double(max(1, w * h))
      let fgHex = bytes.withUnsafeBufferPointer { buf -> [String] in
        guard let base = buf.baseAddress else { return fallbackHex }
        let res = extractDominantHex(bytes: base, width: w, height: h, useAlpha: true)
        return res.isEmpty ? fallbackHex : res
      }

      if coverage < 0.012 || (maxX - minX) < 36 || (maxY - minY) < 36 {
        return ["ok": false, "quality": "skipped_tiny", "coverage": coverage, "dominantHex": fallbackHex]
      }
      if coverage > 0.92 {
        return ["ok": false, "quality": "skipped_cluttered", "coverage": coverage, "dominantHex": fgHex]
      }

      let pad = 6
      let cropX = max(0, minX - pad)
      let cropY = max(0, minY - pad)
      let cropW = min(w - cropX, (maxX - minX + 1) + pad * 2)
      let cropH = min(h - cropY, (maxY - minY + 1) + pad * 2)

      guard let cropped = cg.cropping(to: CGRect(x: cropX, y: cropY, width: cropW, height: cropH)),
            let cs = CGColorSpace(name: CGColorSpace.sRGB),
            let outCtx = CGContext(
              data: nil, width: 640, height: 640, bitsPerComponent: 8, bytesPerRow: 0,
              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
            ) else {
        return ["ok": false, "quality": "unavailable", "coverage": coverage, "dominantHex": fgHex]
      }

      let scale = min(560.0 / CGFloat(cropW), 560.0 / CGFloat(cropH))
      let drawW = CGFloat(cropW) * scale
      let drawH = CGFloat(cropH) * scale
      outCtx.interpolationQuality = .high
      outCtx.clear(CGRect(x: 0, y: 0, width: 640, height: 640))
      outCtx.draw(cropped, in: CGRect(x: (640.0 - drawW) / 2.0, y: (640.0 - drawH) / 2.0, width: drawW, height: drawH))

      guard let normCg = outCtx.makeImage(),
            let png = UIImage(cgImage: normCg).pngData() else {
        return ["ok": false, "quality": "unavailable", "coverage": coverage, "dominantHex": fgHex]
      }
      try png.write(to: outUrl)
      return ["ok": true, "quality": "good", "coverage": coverage, "dominantHex": fgHex]
    } catch {
      return ["ok": false, "quality": "unavailable", "coverage": 0.0, "dominantHex": fallbackHex]
    }
  }

  private func renderRgbaBytes(_ cg: CGImage) -> [UInt8]? {
    let w = cg.width, h = cg.height
    var bytes = [UInt8](repeating: 0, count: w * h * 4)
    guard let cs = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
    let ok = bytes.withUnsafeMutableBytes { raw -> Bool in
      guard let ptr = raw.baseAddress,
            let ctx = CGContext(
              data: ptr, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
            ) else { return false }
      ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
      return true
    }
    return ok ? bytes : nil
  }

  private func extractDominantHex(
    bytes: UnsafePointer<UInt8>, width: Int, height: Int, useAlpha: Bool
  ) -> [String] {
    var counts = [Int: (count: Int, rSum: Int, gSum: Int, bSum: Int)]()
    let step = max(1, min(width, height) / 200)
    let xStart = useAlpha ? 0 : width / 4
    let xEnd = useAlpha ? width : (width * 3) / 4
    let yStart = useAlpha ? 0 : height / 4
    let yEnd = useAlpha ? height : (height * 3) / 4

    for y in stride(from: yStart, to: yEnd, by: step) {
      for x in stride(from: xStart, to: xEnd, by: step) {
        let off = (y * width + x) * 4
        let a = Int(bytes[off + 3])
        if useAlpha && a < 200 { continue }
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
        let dr = p.r - r, dg = p.g - g, db = p.b - b
        return (dr * dr + dg * dg + db * db) > (55 * 55)
      }
      if distinct {
        picked.append((r, g, b))
        if picked.count >= 2 { break }
      }
    }
    return picked.map { String(format: "#%02X%02X%02X", $0.r, $0.g, $0.b) }
  }
}
