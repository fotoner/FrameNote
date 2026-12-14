import AVFoundation
import AppKit
import CryptoKit
import Foundation

struct Media {
  let playback: Playback
  let movie: URL
  let sha: String
  let duration: Double
  let rate: Double
  let frames: Int
  let dimensions: CGSize
  let cuts: [[String: Any]]
  let hits: [[Any]]
  let timedCuts: Bool
  let poster: String
  let store: URL

  static func table(_ url: URL) -> [[String]] {
    guard let data = try? String(contentsOf: url, encoding: .utf8) else { return [] }
    return data.split(whereSeparator: { $0.isNewline }).map { line in
      var result = [String]()
      var cell = ""
      var quoted = false
      for ch in line {
        if ch == "\"" {
          quoted.toggle()
        } else if ch == "," && !quoted {
          result.append(cell)
          cell = ""
        } else {
          cell.append(ch)
        }
      }
      result.append(cell)
      return result
    }
  }

  static func index(_ movie: URL, _ count: Int) -> ([[String: Any]], [[Any]]) {
    let parent = movie.deletingLastPathComponent()
    let stem = movie.deletingPathExtension().lastPathComponent
    for label in [stem, String(stem.split(separator: "-").last ?? "")] where !label.isEmpty {
      for dir in [parent, parent.appendingPathComponent(label + "-편집자료")] {
        let rows = table(dir.appendingPathComponent(label + "-편집표.csv"))
        guard let head = rows.first, head.count >= 8, head[3] == "시작 프레임", head[4] == "끝 프레임(미포함)"
        else { continue }
        var list = [[String: Any]]()
        var last = 0
        for r in rows.dropFirst() {
          guard r.count >= 8, let a = Int(r[3]), let b = Int(r[4]), a == last, b > a, b <= count
          else {
            list = []
            break
          }
          list.append(["id": list.count + 1, "start": a, "end": b, "desc": r[6], "assets": r[7]])
          last = b
        }
        if !list.isEmpty && last == count {
          var hits = [[Any]]()
          for r in table(dir.appendingPathComponent(label + "-박자.csv")).dropFirst()
          where r.count >= 5 {
            if let f = Int(r[1]), f >= 0, f < count { hits.append([f, r[4]]) }
          }
          return (list, hits)
        }
      }
    }
    return ([], [])
  }

  static func image(_ file: URL, _ seconds: Double, large: Bool = false) async -> String {
    let g = AVAssetImageGenerator(asset: AVURLAsset(url: file))
    g.appliesPreferredTrackTransform = true
    g.maximumSize = large ? CGSize(width: 1600, height: 1000) : CGSize(width: 288, height: 180)
    g.requestedTimeToleranceBefore = .zero
    g.requestedTimeToleranceAfter = .zero
    let when = CMTime(seconds: seconds, preferredTimescale: 60000)
    guard let frame = try? await g.image(at: when).image,
      let jpeg = NSBitmapImageRep(cgImage: frame).representation(
        using: .jpeg, properties: [.compressionFactor: large ? 0.91 : 0.78])
    else { return "" }
    return "data:image/jpeg;base64," + jpeg.base64EncodedString()
  }
  init(file: URL, folder: URL, inside root: URL = FileManager.default.temporaryDirectory)
    async throws
  {
    guard (try file.resourceValues(forKeys: [.isRegularFileKey])).isRegularFile == true else {
      throw Fault.video
    }
    playback = try Playback(file, inside: root)
    let asset = AVURLAsset(
      url: playback.asset, options: [AVURLAssetPreferPreciseDurationAndTimingKey: true])
    guard let track = try await asset.loadTracks(withMediaType: .video).first else {
      throw Fault.video
    }
    let (range, playable, nominal, natural, transform) = try await track.load(
      .timeRange, .isPlayable, .nominalFrameRate, .naturalSize, .preferredTransform)
    let d = range.duration.seconds
    guard d.isFinite, d > 0, playable else { throw Fault.video }
    let fps = Double(nominal)
    let fr = fps > 0 && fps.isFinite ? fps : 30
    let total = max(1, Int(round(d * fr)))
    let dims = natural.applying(transform)
    let f = try FileHandle(forReadingFrom: playback.asset)
    defer { try? f.close() }
    var hash = SHA256()
    while let data = try f.read(upToCount: 1024 * 1024 * 4), !data.isEmpty {
      hash.update(data: data)
    }
    let hex = hash.finalize().map { String(format: "%02x", $0) }.joined()
    let (scenes, accents) = Media.index(file, total)
    var items = scenes
    if items.isEmpty {
      let strideSec =
        [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800].first(where: { d / Double($0) <= 80 })
        ?? 3600
      let step = max(1, Int(round(Double(strideSec) * fr)))
      for a in stride(from: 0, to: total, by: step) {
        items.append([
          "id": items.count + 1, "start": a, "end": min(total, a + step),
          "desc": "\(strideSec)초 구간", "assets": "",
        ])
      }
    }
    let suffix = "--" + String(hex.prefix(20)) + ".json"
    let stem = String(file.deletingPathExtension().lastPathComponent.prefix(50))
    let existing = (try? FileManager.default.contentsOfDirectory(atPath: folder.path))?.first {
      $0.hasSuffix(suffix)
    }
    store = folder.appendingPathComponent(existing ?? stem + suffix)
    movie = file
    sha = hex
    duration = d
    rate = fr
    frames = total
    cuts = items
    hits = accents
    timedCuts = !scenes.isEmpty
    dimensions = CGSize(width: abs(dims.width), height: abs(dims.height))
    poster = await Media.image(playback.asset, min(1.5, d * 0.12), large: true)
  }
  var data: [String: Any] {
    [
      "file": movie.lastPathComponent, "url": playback.asset.absoluteString, "sha": sha,
      "fps": rate, "frames": frames, "duration": duration,
      "width": dimensions.width, "height": dimensions.height, "poster": poster, "cuts": cuts,
      "accents": hits, "timedCuts": timedCuts,
    ]
  }
  func waveform() async -> [Int] {
    let asset = AVURLAsset(url: playback.asset)
    guard let reader = try? AVAssetReader(asset: asset),
      let track = try? await asset.loadTracks(withMediaType: .audio).first
    else { return [] }
    let spec: [String: Any] = [
      AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 32, AVLinearPCMIsFloatKey: true,
      AVLinearPCMIsNonInterleaved: false, AVLinearPCMIsBigEndianKey: false,
    ]
    let out = AVAssetReaderTrackOutput(track: track, outputSettings: spec)
    out.alwaysCopiesSampleData = false
    guard reader.canAdd(out) else { return [] }
    reader.add(out)
    guard reader.startReading() else { return [] }
    let n = 2048
    var sum = [Double](repeating: 0, count: n)
    var cnt = [Int](repeating: 0, count: n)
    while let buf = out.copyNextSampleBuffer() {
      if Task.isCancelled {
        reader.cancelReading()
        return []
      }
      guard let blk = CMSampleBufferGetDataBuffer(buf) else { continue }
      let start = CMSampleBufferGetPresentationTimeStamp(buf).seconds
      let dur = CMSampleBufferGetDuration(buf).seconds
      if !start.isFinite || !dur.isFinite { continue }
      var raw: UnsafeMutablePointer<Int8>?
      var size = 0
      var len = 0
      guard
        CMBlockBufferGetDataPointer(
          blk, atOffset: 0, lengthAtOffsetOut: &len, totalLengthOut: &size, dataPointerOut: &raw)
          == 0, let ptr = raw, len == size
      else { continue }
      let values = UnsafeRawPointer(ptr).assumingMemoryBound(to: Float.self)
      let count = size / 4
      for j in stride(from: 0, to: count, by: 7) {
        let bucket = Int((start + dur * Double(j) / Double(count)) / duration * Double(n))
        if bucket >= 0 && bucket < n {
          let v = Double(values[j])
          sum[bucket] += v * v
          cnt[bucket] += 1
        }
      }
    }
    let rms = sum.enumerated().map { sqrt($0.element / Double(max(1, cnt[$0.offset]))) }
    let peak = max(0.00001, rms.sorted()[n - 5])
    return rms.map { $0.isFinite ? Int(100 * pow(min(1, $0 / peak), 0.85)) : 0 }
  }
}
