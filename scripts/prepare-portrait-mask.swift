// Run from the repository root. Produces only an alpha matte; the original
// photograph is never rewritten and all portrait colours come from that file.
import AppKit
import CoreImage
import Vision

let source = URL(fileURLWithPath: "assets/img/avatar.png")
let destination = URL(fileURLWithPath: "assets/img/profile/portrait-mask.png")
let handler = VNImageRequestHandler(url: source, options: [:])
let request = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([request])
guard let result = request.results?.first, !result.allInstances.isEmpty else {
    fatalError("No foreground subject detected in the original portrait")
}
let buffer = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
let alpha = CIImage(cvPixelBuffer: buffer).applyingFilter("CIMaskToAlpha")
let context = CIContext(options: [.workingColorSpace: NSNull()])
guard let image = context.createCGImage(alpha, from: alpha.extent),
      let png = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:]) else {
    fatalError("Could not encode the portrait matte")
}
try png.write(to: destination)
print("Prepared \(image.width) × \(image.height) subject alpha matte. Original portrait unchanged.")
