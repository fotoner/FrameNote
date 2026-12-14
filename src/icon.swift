import AppKit

let dir = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
for n in [16, 32, 128, 256, 512] {
  for scale in [1, 2] {
    let px = n * scale
    let ctx = CGContext(
      data: nil, width: px, height: px, bitsPerComponent: 8, bytesPerRow: px * 4,
      space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.scaleBy(x: CGFloat(px) / 1024, y: CGFloat(px) / 1024)
    let box = CGPath(
      roundedRect: CGRect(x: 85, y: 85, width: 854, height: 854), cornerWidth: 193,
      cornerHeight: 193, transform: nil)
    ctx.saveGState()
    ctx.setShadow(
      offset: CGSize(width: 0, height: -16), blur: 38, color: CGColor(gray: 0, alpha: 0.29))
    ctx.setFillColor(CGColor(gray: 0.12, alpha: 1))
    ctx.addPath(box)
    ctx.fillPath()
    ctx.restoreGState()
    func gradient(_ path: CGPath, _ c: CGColor, _ d: CGColor) {
      ctx.saveGState()
      ctx.addPath(path)
      ctx.clip()
      let g = CGGradient(
        colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [c, d] as CFArray, locations: [0, 1])!
      ctx.drawLinearGradient(
        g, start: CGPoint(x: 360, y: 878), end: CGPoint(x: 650, y: 165),
        options: [.drawsAfterEndLocation, .drawsBeforeStartLocation])
      ctx.restoreGState()
    }
    gradient(
      box, CGColor(red: 0.215, green: 0.21, blue: 0.242, alpha: 1),
      CGColor(red: 0.053, green: 0.05, blue: 0.072, alpha: 1))
    let note = CGMutablePath()
    note.move(to: CGPoint(x: 223, y: 660))
    note.addQuadCurve(to: CGPoint(x: 333, y: 770), control: CGPoint(x: 223, y: 770))
    note.addLine(to: CGPoint(x: 691, y: 770))
    note.addQuadCurve(to: CGPoint(x: 801, y: 660), control: CGPoint(x: 801, y: 770))
    note.addLine(to: CGPoint(x: 801, y: 445))
    note.addQuadCurve(to: CGPoint(x: 691, y: 335), control: CGPoint(x: 801, y: 335))
    note.addLine(to: CGPoint(x: 496, y: 335))
    note.addLine(to: CGPoint(x: 330, y: 207))
    note.addLine(to: CGPoint(x: 330, y: 335))
    note.addQuadCurve(to: CGPoint(x: 223, y: 445), control: CGPoint(x: 223, y: 335))
    note.closeSubpath()
    gradient(
      note, CGColor(red: 1, green: 0.64, blue: 0.43, alpha: 1),
      CGColor(red: 0.99, green: 0.239, blue: 0.31, alpha: 1))
    ctx.setFillColor(CGColor(red: 0.115, green: 0.088, blue: 0.111, alpha: 1))
    ctx.move(to: CGPoint(x: 445, y: 672))
    ctx.addLine(to: CGPoint(x: 641, y: 553))
    ctx.addLine(to: CGPoint(x: 445, y: 434))
    ctx.closePath()
    ctx.fillPath()
    let name = "icon_\(n)x\(n)" + (scale == 2 ? "@2x" : "") + ".png"
    try NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!
      .write(to: dir.appendingPathComponent(name))
  }
}
