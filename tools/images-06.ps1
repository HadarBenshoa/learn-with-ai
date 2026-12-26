# Crops raw captures for lesson 6 and paints over the profile photo, plan badge and private notebooks.
param([Parameter(Mandatory)][string]$Raw, [Parameter(Mandatory)][string]$Out)
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force $Out | Out-Null
function Save-Shot($src, $name, $crop, $masks) {
  $file = Get-ChildItem $Raw -Filter "*-$src.jpg" | Select-Object -First 1
  if (-not $file) { throw "missing capture $src" }
  $img = New-Object Drawing.Bitmap $file.FullName
  $bmp = New-Object Drawing.Bitmap $img.Width, $img.Height
  $g = [Drawing.Graphics]::FromImage($bmp)
  $g.DrawImage($img, 0, 0, $img.Width, $img.Height)
  # each mask: x, y, w, h, and the point whose colour fills it
  foreach ($m in $masks) {
    $b = New-Object Drawing.SolidBrush ($img.GetPixel($m[4], $m[5]))
    $g.FillRectangle($b, $m[0], $m[1], $m[2], $m[3])
  }
  $cut = $bmp.Clone((New-Object Drawing.Rectangle $crop[0], $crop[1], $crop[2], $crop[3]), [Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $cut.Save((Join-Path $Out "$name.png"), [Drawing.Imaging.ImageFormat]::Png)
  "$name $($img.Width)x$($img.Height) -> $($cut.Width)x$($cut.Height)"
  $g.Dispose(); $cut.Dispose(); $bmp.Dispose(); $img.Dispose()
}
Save-Shot 'pt1m7m' '01-studio' @(12, 200, 560, 300) @()
Save-Shot 'pb0pcy' '02-format' @(103, 37, 894, 687) @()
Save-Shot 'p5vwtz' '03-topic'  @(103, 59, 894, 643) @()
Save-Shot '1jbyud' '04-wait'   @(12, 485, 560, 255) @()
Save-Shot 'dvs13w' '05-player' @(12, 560, 420, 200) @()
Save-Shot 'inib8z' '06-video'  @(103, 37, 894, 687) @()
Save-Shot 'oqb702' '07-watch'  @(12, 64, 660, 690)  @()
