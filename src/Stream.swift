import Darwin
import Foundation

// Limit WebKit's read access to the page and the clips selected for this review.
final class Playback {
  let dir: URL
  let asset: URL
  let ui: URL
  init(_ movie: URL, inside root: URL = FileManager.default.temporaryDirectory) throws {
    let fm = FileManager.default
    dir = root.appendingPathComponent("FrameNote-" + UUID().uuidString, isDirectory: true)
    ui = dir.appendingPathComponent("index.html")
    asset = dir.appendingPathComponent("clip").appendingPathExtension(movie.pathExtension)
    try fm.createDirectory(
      at: dir, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
    do {
      try fm.copyItem(at: page, to: ui)
      if clonefile(movie.path, asset.path, 0) != 0 {
        try fm.copyItem(at: movie, to: asset)
      }
    } catch {
      try? fm.removeItem(at: dir)
      throw error
    }
  }
  func cleanup() { try? FileManager.default.removeItem(at: dir) }
  deinit { cleanup() }
}
