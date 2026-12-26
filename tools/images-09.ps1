# Crops raw captures for lesson 9 and paints over the profile photo, plan badge and private notebooks.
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
Save-Shot 'vfq4ju' '01-menu'     @(340, 310, 540, 380) @()
Save-Shot 'yxvmn9' '02-on'       @(180, 310, 700, 160) @()
Save-Shot 'ar3j5w' '03-plan'     @(160, 110, 740, 470) @()
Save-Shot 'j3z9oa' '04-step'     @(160, 14, 740, 400) @()
Save-Shot 'bu44mw' '05-wrong'    @(160, 14, 740, 300) @()
Save-Shot 'usm94d' '06-hint'     @(160, 14, 740, 300) @()
Save-Shot 'dq0j7l' '07-quiz'     @(160, 14, 740, 300) @()
Save-Shot 'gmk53g' '08-feedback' @(160, 14, 740, 330) @()
Save-Shot '922zbj' '09-off'      @(180, 596, 700, 150) @()
