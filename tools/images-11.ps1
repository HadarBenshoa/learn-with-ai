# Crops raw captures for lesson 11 and paints over the profile photo, plan badge and private notebooks.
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
Save-Shot 'bbjqt0' '01-home'     @(0, 0, 1100, 480) @()
Save-Shot 'l7uk6a' '02-ask'      @(180, 285, 700, 145) @()
Save-Shot 'agt1n6' '03-answer'   @(380, 105, 650, 445) @()
Save-Shot 'kw1b7i' '04-hover'    @(280, 305, 740, 350) @()
Save-Shot 'fwmmhp' '05-list'     @(5, 95, 345, 370) @()
Save-Shot 'zhd1zg' '06-open'     @(225, 0, 725, 290) @(,@(938, 12, 14, 30, 700, 6))
Save-Shot 'jq2th8' '07-more'     @(370, 360, 670, 365) @()
Save-Shot 'eh7xxt' '08-mode'     @(180, 318, 700, 435) @()
Save-Shot 'jpjqh7' '09-learn'    @(325, 60, 600, 380) @()
Save-Shot 'mijlbr' '10-fix'      @(325, 228, 600, 280) @()
Save-Shot 'sfw1c4' '11-prove'    @(310, 228, 615, 412) @()
