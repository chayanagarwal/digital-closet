package expo.modules.garmentvision

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.net.Uri
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream
import kotlin.math.max
import kotlin.math.min

/**
 * 100% On-Device Android Garment Processor (Google ML Kit Subject Segmentation):
 * - Runs completely on-device (0 servers, 0 AI tokens)
 * - Extracts dominant garment colours via quantized RGB histogram
 * - Validates mask coverage (rejects cluttered >92% or tiny <1.2% masks cleanly)
 * - Auto-crops tightly and centers proportionally inside a crisp 640x640 transparent PNG
 */
class GarmentVisionModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GarmentVision")

    AsyncFunction("processGarment") { inputUri: String, outputUri: String ->
      runProcessGarment(inputUri, outputUri)
    }
  }

  private fun toFilePath(uriOrPath: String): String {
    return if (uriOrPath.startsWith("file://")) {
      Uri.parse(uriOrPath).path ?: uriOrPath.removePrefix("file://")
    } else {
      uriOrPath
    }
  }

  private fun runProcessGarment(inputUri: String, outputUri: String): Map<String, Any> {
    val inFile = File(toFilePath(inputUri))
    if (!inFile.exists()) {
      return mapOf(
        "ok" to false,
        "quality" to "unavailable",
        "coverage" to 0.0,
        "dominantHex" to emptyList<String>()
      )
    }

    val src = BitmapFactory.decodeFile(inFile.absolutePath)
      ?: return mapOf(
        "ok" to false,
        "quality" to "unavailable",
        "coverage" to 0.0,
        "dominantHex" to emptyList<String>()
      )

    val w = src.width
    val h = src.height
    val pixels = IntArray(w * h)
    src.getPixels(pixels, 0, w, 0, 0, w, h)
    val fallbackHex = extractDominantHex(pixels, w, h, mask = null)

    try {
      val options = SubjectSegmenterOptions.Builder()
        .enableForegroundConfidenceMask()
        .build()
      val segmenter = SubjectSegmentation.getClient(options)
      val image = InputImage.fromBitmap(src, 0)
      val result = Tasks.await(segmenter.process(image))
      val maskBuf = result.foregroundConfidenceMask
      segmenter.close()

      if (maskBuf == null) {
        src.recycle()
        return mapOf(
          "ok" to false,
          "quality" to "unavailable",
          "coverage" to 0.0,
          "dominantHex" to fallbackHex
        )
      }

      maskBuf.rewind()
      val conf = FloatArray(w * h)
      maskBuf.get(conf)

      var minX = w
      var minY = h
      var maxX = 0
      var maxY = 0
      var fgCount = 0

      for (y in 0 until h) {
        val row = y * w
        for (x in 0 until w) {
          if (conf[row + x] >= 0.5f) {
            fgCount++
            if (x < minX) minX = x
            if (x > maxX) maxX = x
            if (y < minY) minY = y
            if (y > maxY) maxY = y
          }
        }
      }

      val coverage = fgCount.toDouble() / max(1, w * h).toDouble()
      val fgHex = extractDominantHex(pixels, w, h, mask = conf).ifEmpty { fallbackHex }

      if (coverage < 0.012 || (maxX - minX) < 36 || (maxY - minY) < 36) {
        src.recycle()
        return mapOf(
          "ok" to false,
          "quality" to "skipped_tiny",
          "coverage" to coverage,
          "dominantHex" to fallbackHex
        )
      }
      if (coverage > 0.92) {
        src.recycle()
        return mapOf(
          "ok" to false,
          "quality" to "skipped_cluttered",
          "coverage" to coverage,
          "dominantHex" to fgHex
        )
      }

      // Build tightly cropped RGBA bitmap with soft ML Kit confidence alpha
      val pad = 6
      val cropX = max(0, minX - pad)
      val cropY = max(0, minY - pad)
      val cropW = min(w - cropX, (maxX - minX + 1) + pad * 2)
      val cropH = min(h - cropY, (maxY - minY + 1) + pad * 2)

      val croppedPixels = IntArray(cropW * cropH)
      for (y in 0 until cropH) {
        val srcRow = (cropY + y) * w + cropX
        val dstRow = y * cropW
        for (x in 0 until cropW) {
          val c = conf[srcRow + x]
          val alpha = when {
            c >= 0.85f -> 255
            c <= 0.15f -> 0
            else -> ((c - 0.15f) / 0.70f * 255f).toInt().coerceIn(0, 255)
          }
          val rgb = pixels[srcRow + x] and 0x00FFFFFF
          croppedPixels[dstRow + x] = (alpha shl 24) or rgb
        }
      }
      src.recycle()

      val croppedBmp = Bitmap.createBitmap(croppedPixels, cropW, cropH, Bitmap.Config.ARGB_8888)

      // Center-fit proportionally inside a clean 640x640 transparent studio square
      val canvasSize = 640
      val maxInner = 560f
      val scale = min(maxInner / cropW.toFloat(), maxInner / cropH.toFloat())
      val drawW = (cropW * scale).toInt().coerceAtLeast(1)
      val drawH = (cropH * scale).toInt().coerceAtLeast(1)
      val left = (canvasSize - drawW) / 2
      val top = (canvasSize - drawH) / 2

      val outBmp = Bitmap.createBitmap(canvasSize, canvasSize, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(outBmp)
      val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
      canvas.drawBitmap(
        croppedBmp,
        Rect(0, 0, cropW, cropH),
        Rect(left, top, left + drawW, top + drawH),
        paint
      )
      croppedBmp.recycle()

      val outFile = File(toFilePath(outputUri))
      outFile.parentFile?.mkdirs()
      FileOutputStream(outFile).use { fos ->
        outBmp.compress(Bitmap.CompressFormat.PNG, 100, fos)
      }
      outBmp.recycle()

      return mapOf(
        "ok" to true,
        "quality" to "good",
        "coverage" to coverage,
        "dominantHex" to fgHex
      )
    } catch (_: Throwable) {
      if (!src.isRecycled) src.recycle()
      return mapOf(
        "ok" to false,
        "quality" to "unavailable",
        "coverage" to 0.0,
        "dominantHex" to fallbackHex
      )
    }
  }

  private fun extractDominantHex(
    pixels: IntArray,
    width: Int,
    height: Int,
    mask: FloatArray?
  ): List<String> {
    data class Bucket(var count: Int = 0, var r: Long = 0, var g: Long = 0, var b: Long = 0)

    val counts = HashMap<Int, Bucket>()
    val step = max(1, min(width, height) / 200)
    val xStart = if (mask != null) 0 else width / 4
    val xEnd = if (mask != null) width else (width * 3) / 4
    val yStart = if (mask != null) 0 else height / 4
    val yEnd = if (mask != null) height else (height * 3) / 4

    var y = yStart
    while (y < yEnd) {
      val row = y * width
      var x = xStart
      while (x < xEnd) {
        val idx = row + x
        if (mask != null && mask[idx] < 0.75f) {
          x += step
          continue
        }
        val px = pixels[idx]
        val r = Color.red(px)
        val g = Color.green(px)
        val b = Color.blue(px)
        val key = ((r shr 4) shl 8) or ((g shr 4) shl 4) or (b shr 4)
        val bucket = counts.getOrPut(key) { Bucket() }
        bucket.count++
        bucket.r += r
        bucket.g += g
        bucket.b += b
        x += step
      }
      y += step
    }

    val sorted = counts.values.sortedByDescending { it.count }
    val picked = mutableListOf<Triple<Int, Int, Int>>()
    for (bucket in sorted) {
      if (bucket.count < 8) break
      val r = (bucket.r / bucket.count).toInt()
      val g = (bucket.g / bucket.count).toInt()
      val b = (bucket.b / bucket.count).toInt()
      val distinct = picked.all { (pr, pg, pb) ->
        val dr = pr - r
        val dg = pg - g
        val db = pb - b
        (dr * dr + dg * dg + db * db) > (55 * 55)
      }
      if (distinct) {
        picked.add(Triple(r, g, b))
        if (picked.size >= 2) break
      }
    }
    return picked.map { (r, g, b) -> String.format("#%02X%02X%02X", r, g, b) }
  }
}
