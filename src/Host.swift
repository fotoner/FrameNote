import AppKit
import UniformTypeIdentifiers
import WebKit

let page = Bundle.main.url(forResource: "index", withExtension: "html")!
#if CHECK
  let folder = Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent(
    ProcessInfo.processInfo.environment["RUN"] ?? "Reviews")
#else
  let folder = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    .appendingPathComponent("FrameNote")
#endif
let jsonKey = "framenote-1"
enum Fault: String, LocalizedError {
  case corrupt = "파일 형식을 인식할 수 없습니다. 기존 피드백은 그대로 두었습니다."
  case stale = "피드백 파일이 바뀌었습니다. 의견을 복사하고 다시 열어 주세요."
  case invalid = "저장할 내용을 확인해 주세요."
  case video = "이 Mac에서 재생할 수 있는 영상 파일을 선택해 주세요."
  var errorDescription: String? { rawValue }
}
@MainActor final class DropWeb: WKWebView {
  var accept: ((URL) -> Void)?
  func url(_ sender: NSDraggingInfo) -> URL? {
    let opts: [NSPasteboard.ReadingOptionKey: Any] = [.urlReadingFileURLsOnly: true]
    return
      (sender.draggingPasteboard.readObjects(forClasses: [NSURL.self], options: opts) as? [URL])?
      .first
  }
  override func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation {
    url(sender) != nil ? .copy : []
  }
  override func draggingUpdated(_ sender: NSDraggingInfo) -> NSDragOperation {
    draggingEntered(sender)
  }
  override func prepareForDragOperation(_ sender: NSDraggingInfo) -> Bool { url(sender) != nil }
  override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
    guard let f = url(sender) else { return false }
    accept?(f)
    return true
  }
}
@MainActor
final class Host: NSObject, NSApplicationDelegate, WKNavigationDelegate,
  WKScriptMessageHandlerWithReply, NSWindowDelegate
{
  var window: NSWindow!
  var web: DropWeb!
  var loaded = false, busy = false, opening = false
  var media: Media?
  var reference: Media?
  var early: URL?
  var last: Data?
  var store: URL { media!.store }
  var analysis: Task<Void, Never>?
  var settingsURL: URL { folder.appendingPathComponent("버튼설정.json") }
  func applicationDidFinishLaunching(_ notification: Notification) {
    let menu = NSMenu()
    func addMenu(_ name: String, _ items: [(String, Selector, String)]) {
      let item = NSMenuItem()
      let sub = NSMenu(title: name)
      for (title, action, key) in items {
        sub.addItem(withTitle: title, action: action, keyEquivalent: key)
      }
      item.submenu = sub
      menu.addItem(item)
    }
    addMenu("FrameNote", [("FrameNote 종료", #selector(NSApplication.terminate(_:)), "q")])
    addMenu(
      "파일",
      [
        ("영상 열기…", #selector(pick), "o"), ("피드백 폴더 열기", #selector(reveal), "O"),
        ("닫기", #selector(NSWindow.performClose(_:)), "w"),
      ])
    addMenu(
      "편집",
      [
        ("실행 취소", Selector(("undo:")), "z"), ("다시 실행", Selector(("redo:")), "Z"),
        ("잘라내기", #selector(NSText.cut(_:)), "x"), ("복사", #selector(NSText.copy(_:)), "c"),
        ("붙여넣기", #selector(NSText.paste(_:)), "v"), ("모두 선택", #selector(NSText.selectAll(_:)), "a"),
      ])
    addMenu("윈도우", [("최소화", #selector(NSWindow.performMiniaturize(_:)), "m")])
    NSApp.mainMenu = menu
    let display = NSScreen.main?.visibleFrame.size ?? CGSize(width: 1440, height: 920)
    let size = NSSize(width: min(1460, display.width - 38), height: min(892, display.height - 56))
    window = NSWindow(
      contentRect: NSRect(origin: .zero, size: size),
      styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false
    )
    window.appearance = NSAppearance(named: .darkAqua)
    window.contentMinSize = NSSize(width: 960, height: 610)
    window.center()
    window.isReleasedWhenClosed = false
    window.delegate = self
    if let url = early { open(url) } else { show(nil) }
    window.makeKeyAndOrderFront(nil)
    #if !CHECK
      NSApp.activate(ignoringOtherApps: true)
    #endif
  }
  func application(_ sender: NSApplication, open urls: [URL]) {
    guard let url = urls.first else { return }
    if window == nil { early = url } else { open(url) }
  }
  @objc func pick() {
    guard !opening else { return }
    web?.evaluateJavaScript("document.querySelector('video')?.pause()", completionHandler: nil)
    let panel = NSOpenPanel()
    panel.allowedContentTypes = [.movie, .video, .mpeg4Movie, .quickTimeMovie]
    panel.canChooseDirectories = false
    panel.allowsMultipleSelection = false
    panel.beginSheetModal(for: window) { [weak self] res in
      if res == .OK, let url = panel.url { self?.open(url) }
    }
  }
  @objc func reveal() {
    if let m = media, FileManager.default.fileExists(atPath: m.store.path) {
      NSWorkspace.shared.activateFileViewerSelecting([m.store])
    } else {
      do {
        try makeFolder()
        NSWorkspace.shared.open(folder)
      } catch { notice(error) }
    }
  }
  func makeFolder() throws {
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
  }
  func notice(_ e: Error) {
    #if CHECK
      print("notice", e)
      fflush(stdout)
      exit(2)
    #else
      let a = NSAlert()
      a.messageText = "영상을 열 수 없습니다"
      a.informativeText = e.localizedDescription
      a.beginSheetModal(for: window)
    #endif
  }
  func open(_ url: URL) {
    #if CHECK
      print("test opening", url.path)
      fflush(stdout)
    #endif
    guard !opening, url.isFileURL, canLeave("열기") else { return }
    opening = true
    window.title = "FrameNote  ·  불러오는 중…"
    web?.evaluateJavaScript("window.freezeForOpen?.(true)", completionHandler: nil)
    Task { [weak self] in
      guard let self else { return }
      defer { opening = false }
      do {
        let item = try await Media(file: url, folder: folder)
        show(item)
      } catch {
        if web == nil { show(nil) }
        window.title = "FrameNote"
        _ = try? await web.evaluateJavaScript("window.freezeForOpen?.(false)")
        notice(error)
      }
    }
  }
  func show(_ item: Media?) {
    analysis?.cancel()
    web?.configuration.userContentController.removeScriptMessageHandler(
      forName: "review", contentWorld: .page)
    loaded = false
    last = nil
    busy = false
    reference = nil
    media = item
    let cfg = WKWebViewConfiguration()

    cfg.websiteDataStore = .nonPersistent()
    cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "review")
    cfg.mediaTypesRequiringUserActionForPlayback = []
    web = DropWeb(frame: window.contentView!.bounds, configuration: cfg)
    web.underPageBackgroundColor = NSColor(calibratedWhite: 0.062, alpha: 1)
    web.navigationDelegate = self
    web.accept = { [weak self] url in self?.open(url) }
    web.registerForDraggedTypes([.fileURL])
    window.contentView = web
    window.makeFirstResponder(web)
    window.title = "FrameNote" + (item.map { "   ·   " + $0.movie.lastPathComponent } ?? "")
    #if CHECK
      print("test loading", item?.rate as Any)
      fflush(stdout)
    #endif
    let url = item?.playback.ui ?? page
    web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
  }
  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    decisionHandler(
      action.request.url?.standardizedFileURL.path
        == (media?.playback.ui ?? page).standardizedFileURL.path ? .allow : .cancel)
  }
  func read(_ url: URL) throws -> Data? {
    do { return try Data(contentsOf: url) } catch let e as NSError
      where e.domain == NSCocoaErrorDomain && e.code == NSFileReadNoSuchFileError
    { return nil }
  }
  func document(_ data: Data?, for item: Media) throws -> [String: Any]? {
    guard let data else { return nil }
    guard let root = (try JSONSerialization.jsonObject(with: data)) as? [String: Any],
      root["format"] as? String == jsonKey, root["videoSHA256"] as? String == item.sha,
      root["notes"] is [Any]
    else { throw Fault.corrupt }
    return root
  }

  func chooseReference() async -> URL? {
    #if CHECK
      return ProcessInfo.processInfo.environment["REFERENCE"].map { URL(fileURLWithPath: $0) }
    #else
      let panel = NSOpenPanel()
      panel.title = "비교할 영상 선택"
      panel.allowedContentTypes = [.movie, .video, .mpeg4Movie, .quickTimeMovie]
      panel.canChooseDirectories = false
      panel.allowsMultipleSelection = false
      guard await panel.beginSheetModal(for: window) == .OK else { return nil }
      return panel.url
    #endif
  }

  // The reference shares the temporary read scope, never the active save target.
  func compare(_ reply: @escaping (Any?, String?) -> Void) {
    guard !opening, let item = media, reference == nil else {
      reply(nil, Fault.invalid.localizedDescription)
      return
    }
    opening = true
    Task {
      defer { opening = false }
      guard let url = await chooseReference() else {
        reply(NSNull(), nil)
        return
      }
      do {
        let ref = try await Media(file: url, folder: folder, inside: item.playback.dir)
        guard ref.sha != item.sha else {
          reply(nil, "같은 영상입니다. 다른 버전을 선택해 주세요.")
          return
        }
        var result: [String: Any] = [
          "file": ref.movie.lastPathComponent, "url": ref.playback.asset.absoluteString,
          "duration": ref.duration, "frames": ref.frames, "fps": ref.rate, "notes": [],
        ]
        do {
          if let doc = try document(read(ref.store), for: ref) { result["notes"] = doc["notes"] }
        } catch { result["notesError"] = true }
        reference = ref
        reply(result, nil)
      } catch { reply(nil, error.localizedDescription) }
    }
  }

  func userContentController(
    _ controller: WKUserContentController, didReceive m: WKScriptMessage,
    replyHandler: @escaping (Any?, String?) -> Void
  ) {
    guard m.webView === web, m.frameInfo.isMainFrame,
      m.frameInfo.request.url?.standardizedFileURL.path
        == (media?.playback.ui ?? page).standardizedFileURL.path,
      let input = m.body as? [String: Any], let action = input["action"] as? String
    else {
      replyHandler(nil, "잘못된 요청입니다.")
      return
    }
    do {
      switch action {
      #if CHECK
        case "test":
          print("stage", input["value"] as Any)
          fflush(stdout)
          replyHandler(true, nil)
      #endif
      case "open":
        replyHandler(true, nil)
        pick()
      case "media":
        guard let item = media else {
          replyHandler(NSNull(), nil)
          return
        }
        var data = item.data
        if let s = try? Data(contentsOf: settingsURL),
          let labels = try? JSONDecoder().decode([String].self, from: s), labels.count == 6
        {
          data["labels"] = labels
        }
        replyHandler(data, nil)
      case "compare": compare(replyHandler)
      case "endCompare":
        reference = nil
        replyHandler(true, nil)
      case "waves":
        guard let item = media else { throw Fault.invalid }
        analysis = Task {
          let w = await item.waveform()
          replyHandler(w, nil)
        }
      case "image", "still", "referenceImage":
        guard let item = action == "referenceImage" ? reference : media,
          let t = input["value"] as? Double, t >= 0, t <= item.duration
        else { throw Fault.invalid }
        Task {
          let s = await Media.image(item.playback.asset, t, large: action == "still")
          replyHandler(s, nil)
        }
      case "labels":
        guard let labels = input["value"] as? [String], labels.count == 6,
          labels.allSatisfy({ !$0.isEmpty && $0.count <= 16 })
        else { throw Fault.invalid }
        try makeFolder()
        try JSONEncoder().encode(labels).write(to: settingsURL, options: .atomic)
        replyHandler(true, nil)
      case "load":
        guard let item = media else { throw Fault.invalid }
        let data = try read(item.store)
        let root = try document(data, for: item)
        loaded = true
        last = data
        if let root { replyHandler(root, nil) } else { replyHandler(NSNull(), nil) }
      case "save":
        guard loaded, let item = media, let obj = input["value"] as? [String: Any],
          obj["format"] as? String == jsonKey, obj["videoSHA256"] as? String == item.sha,
          obj["notes"] is [Any]
        else { throw Fault.invalid }
        let data = try JSONSerialization.data(
          withJSONObject: obj, options: [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes])
        guard data.count < 32 * 1024 * 1024 else { throw Fault.invalid }
        try makeFolder()
        guard try read(store) == last else { throw Fault.stale }
        try data.write(to: store, options: last == nil ? .withoutOverwriting : .atomic)
        last = data
        replyHandler(true, nil)
      case "copy":
        guard let str = input["value"] as? String else { throw Fault.invalid }
        #if CHECK
          try str.write(
            to: folder.appendingPathComponent("clipboard.txt"), atomically: true, encoding: .utf8)
          replyHandler(true, nil)
        #else
          NSPasteboard.general.clearContents()
          replyHandler(NSPasteboard.general.setString(str, forType: .string), nil)
        #endif
      case "reveal":
        reveal()
        replyHandler(true, nil)
      case "busy":
        busy = input["value"] as? Bool ?? false
        replyHandler(true, nil)
      default: throw Fault.invalid
      }
    } catch { replyHandler(nil, error.localizedDescription) }
  }
  func canLeave(_ action: String) -> Bool {
    if !busy { return true }
    let a = NSAlert()
    a.messageText = "저장되지 않은 의견이 있습니다"
    a.informativeText = "계속 작성하거나 저장하지 않은 내용을 버릴 수 있습니다."
    a.addButton(withTitle: "계속 작성")
    a.addButton(withTitle: "저장하지 않고 " + action)
    return a.runModal() == .alertSecondButtonReturn
  }
  func windowShouldClose(_ sender: NSWindow) -> Bool {
    let ok = canLeave("닫기")
    if ok { busy = false }
    return ok
  }
  func applicationWillTerminate(_ notification: Notification) { media?.playback.cleanup() }
  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
  func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
    canLeave("종료") ? .terminateNow : .terminateCancel
  }
  #if CHECK
    func webView(
      _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
      withError error: Error
    ) {
      print("Failed", error)
      fflush(stdout)
      exit(3)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
      runTests(webView, self)
    }
  #endif
}
@main struct FrameNote {
  @MainActor static func main() {
    let app = NSApplication.shared
    let host = Host()
    #if CHECK
      if CommandLine.arguments.count > 1 {
        host.early = URL(fileURLWithPath: CommandLine.arguments[1])
      }
      DispatchQueue.main.asyncAfter(deadline: .now() + 24) {
        print("timeout")
        exit(4)
      }
    #endif
    app.setActivationPolicy(.regular)
    app.delegate = host
    withExtendedLifetime(host) { app.run() }
  }
}
