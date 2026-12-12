import AppKit
let args=CommandLine.arguments
let size=1024
let rep=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:size,pixelsHigh:size,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
let ctx=NSGraphicsContext(bitmapImageRep:rep)!
NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=ctx
ctx.cgContext.translateBy(x:0,y:1024);ctx.cgContext.scaleBy(x:1,y:-1)
let black=NSColor(calibratedWhite:10/255,alpha:1)
func rect(_ x:Double,_ y:Double,_ w:Double,_ h:Double){black.setFill();NSBezierPath(rect:NSRect(x:x,y:y,width:w,height:h)).fill()}
NSColor.white.setFill();NSBezierPath(roundedRect:NSRect(x:32,y:32,width:960,height:960),xRadius:180,yRadius:180).fill()
rect(708,128,40,88);rect(708,296,40,88);rect(600,236,88,40);rect(768,236,88,40)
NSColor(calibratedRed:225/255,green:6/255,blue:0,alpha:1).setFill();NSBezierPath(ovalIn:NSRect(x:704.8,y:232.8,width:46.4,height:46.4)).fill()
black.setStroke();let folder=NSBezierPath();folder.move(to:NSPoint(x:190,y:450));for p in [(390.0,450.0),(450,510),(830,510),(830,810),(190,810)]{folder.line(to:NSPoint(x:p.0,y:p.1))};folder.close();folder.lineWidth=38;folder.lineJoinStyle = .round;folder.stroke()
for p in [(285.0,610.0,355.0),(425,610,715),(285,710,355),(425,710,615)]{let l=NSBezierPath();l.move(to:NSPoint(x:p.0,y:p.1));l.line(to:NSPoint(x:p.2,y:p.1));l.lineWidth=28;l.stroke()}
NSGraphicsContext.restoreGraphicsState();try rep.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:args[1]))
