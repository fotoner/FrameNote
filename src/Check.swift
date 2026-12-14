import AppKit
import WebKit

// Send native mouse events through WebKit as well as exercising the DOM handlers.
@MainActor private func dragTimeline(_ web: WKWebView, _ window: NSWindow) async throws {
  NSApp.activate(ignoringOtherApps: true)
  window.makeKeyAndOrderFront(nil)
  try await Task.sleep(nanoseconds: 350_000_000)
  let bounds =
    try await web.evaluateJavaScript(
      """
      (()=>{const b=document.getElementById('waveBox').getBoundingClientRect();
      return [b.x,b.y,b.width,b.height]})()
      """) as! [Double]
  func send(_ type: NSEvent.EventType, _ fraction: Double, _ flags: NSEvent.ModifierFlags) {
    let y = bounds[1] + bounds[3] * 0.5
    let point = NSPoint(
      x: bounds[0] + bounds[2] * fraction, y: web.isFlipped ? y : web.bounds.height - y)
    let event = NSEvent.mouseEvent(
      with: type, location: web.convert(point, to: nil), modifierFlags: flags,
      timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber,
      context: nil, eventNumber: 1, clickCount: 1, pressure: type == .leftMouseUp ? 0 : 1)!
    NSApp.postEvent(event, atStart: false)
  }
  for flags: NSEvent.ModifierFlags in [[], .shift] {
    send(.leftMouseDown, 0.15, flags)
    send(.leftMouseDragged, 0.43, flags)
    send(.leftMouseDragged, 0.68, flags)
    send(.leftMouseUp, 0.68, flags)
    try await Task.sleep(nanoseconds: 650_000_000)
    _ = try await web.callAsyncJavaScript(
      """
      const on=document.querySelector('[data-scope].on')?.dataset.scope;
      if(on!==(shift?'range':'point')||Math.abs(film.currentTime-(shift?1.35:6.12))>=.12)
        throw Error('native drag: '+shift+' '+film.currentTime+' '+on+' '+document.visibilityState);
      return true
      """, arguments: ["shift": flags.contains(.shift)], in: nil, contentWorld: .page)
  }
  print("native drag OK")
}

@MainActor func runTests(_ web: WKWebView, _ host: Host) {
  Task { @MainActor in
    let code = """
      const wait=ms=>new Promise(r=>setTimeout(r,ms))
      const until=async(fn)=>{for(let i=0;i<200;i++){if(fn())return;await wait(25)}throw Error('timeout '+String(fn))}
      await wait(650);
      const response = s=>window.webkit.messageHandlers.review.postMessage({action:"test",value:s})
      for(const t of ["error","seeked","seeking","playing","stalled","waiting","suspend","loadeddata"]){
       film.addEventListener(t,()=>response(t+" state "+film.readyState+" at "+film.currentTime+" "+film.networkState));
      }
      """
    func go(_ s: String) async throws {
      let value = try await web.callAsyncJavaScript(
        code + s, arguments: [:], in: nil, contentWorld: .page)
      print(String(describing: value))
      fflush(stdout)
    }
    func shot(_ name: String) async throws {
      let img = try await web.takeSnapshot(configuration: nil)
      if let tiff = img.tiffRepresentation,
        let data = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:])
      {
        try data.write(
          to: Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent(
            name + ".png"))
      }
    }
    do {
      if host.media == nil {
        try await go(
          "if(document.querySelector('#landing').hidden || !document.querySelector('#veil').hidden)throw Error('empty window');return 'welcome OK'"
        )
        try await shot("landing")
        if let chosen = ProcessInfo.processInfo.environment["NEXT"] {
          host.open(URL(fileURLWithPath: chosen))
          return
        }
        exit(0)
      }
      try await go(
        """
         return JSON.stringify({video:[film.duration,film.readyState,film.videoWidth,film.error?.message],state:document.querySelector('#status').textContent,items:document.querySelector('#items').textContent.slice(0,170),screen:document.querySelector('#screen').clientWidth,quick:document.querySelectorAll('#quick button').length,body:document.body.scrollWidth})
        """)
      let scenario = ProcessInfo.processInfo.environment["SCENARIO"] ?? "window"
      try await shot(scenario + "-window")
      if scenario == "compare" {
        try await dragTimeline(web, host.window)
      }
      let tests = try String(
        contentsOf: Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent(
          "checks.js"), encoding: .utf8)
      try await go(tests)
      if scenario == "compare" {
        try await Task.sleep(nanoseconds: 350_000_000)
        try await shot("comparison")
        host.window.setContentSize(NSSize(width: 960, height: 610))
        try await go(
          """
          await wait(300);
          const el=id=>document.getElementById(id);
          for (const id of ['items','viewers','waveBox','quick','target','rangeHint','copy']){
            const rect=el(id).getBoundingClientRect();
            if(rect.left<0||rect.right>innerWidth+1||rect.bottom>innerHeight+1||rect.width<5)throw Error('layout '+id)
          }
          """)
        try await shot("compact")
        try await go(
          """
          document.getElementById('compare').click();
          if(!document.getElementById('referencePane').hidden)throw Error('compare still open');
          """)
      }
      try await Task.sleep(nanoseconds: 400_000_000)
      try await shot(scenario + "-detail")
      host.media?.playback.cleanup()
      print("WK_OK")
      fflush(stdout)
      exit(0)
    } catch {
      print("WK_FAIL", error as NSError, (error as NSError).userInfo)
      fflush(stdout)
      exit(1)
    }
  }
}
