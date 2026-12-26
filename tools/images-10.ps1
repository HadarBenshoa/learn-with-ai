# Crops raw captures for lesson 10 and paints over the profile photo, plan badge and private notebooks.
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
Save-Shot 'bm6w50' '01-home'     @(0, 0, 1100, 480) @()
Save-Shot 'lzu5f4' '02-find'     @(180, 320, 800, 160) @()
Save-Shot '65jonw' '03-on'       @(180, 330, 800, 100) @()
Save-Shot '7fttei' '04-path'     @(180, 70, 800, 490) @()
Save-Shot '672kqo' '05-question' @(180, 130, 800, 430) @()
Save-Shot '0eahp5' '06-wrong'    @(180, 60, 800, 530) @()
Save-Shot 'u1zckm' '07-hint'     @(180, 335, 800, 262) @()
Save-Shot 'l8mb3n' '08-summary'  @(180, 85, 800, 455) @()
Save-Shot 'u1zckm' '09-off'      @(180, 670, 800, 80) @()
