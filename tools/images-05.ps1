# Crops raw captures for lesson 5 and paints over the profile photo, plan badge and private notebooks.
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
Save-Shot '4ys9oe' '01-short'    @(300, 110, 500, 490) @()
Save-Shot 'ablw3a' '02-studio'   @(12, 200, 560, 300)  @()
Save-Shot '1jbgcz' '03-type'     @(110, 41, 880, 679)  @()
Save-Shot '3ofndy' '04-describe' @(110, 114, 880, 533) @()
Save-Shot '637ndi' '05-list'     @(12, 200, 560, 420)  @()
Save-Shot '6czotp' '06-check'    @(12, 64, 660, 690)   @()
Save-Shot 'oi02kf' '07-map-new'  @(110, 162, 880, 437) @()
Save-Shot 'o10sbx' '08-map'      @(250, 150, 630, 480) @()
Save-Shot 'nwkp5t' '09-branch'   @(60, 270, 840, 370)  @()
Save-Shot 'p3q3ui' '10-ask'      @(12, 64, 820, 690)   @()
