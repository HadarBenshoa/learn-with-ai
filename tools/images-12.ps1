# Crops raw captures for lesson 12 and paints over the profile photo, plan badge and private notebooks.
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
Save-Shot 'gur6tl' '01-home'    @(440, 300, 620, 250) @(,@(746, 402, 20, 28, 720, 410))
Save-Shot 'd1bi6q' '02-prompt'  @(450, 90, 600, 380) @()
Save-Shot 'd222wj' '03-learn'   @(440, 300, 620, 200) @()
Save-Shot '59l8rq' '04-on'      @(440, 310, 620, 145) @()
Save-Shot 'p75ilu' '05-answer'  @(450, 90, 600, 490) @()
Save-Shot 'b40xkx' '06-hint'    @(450, 82, 600, 230) @()
Save-Shot 'as65bb' '07-explain' @(450, 82, 600, 365) @()
Save-Shot 'p5hhxg' '08-summary' @(450, 82, 600, 250) @()
