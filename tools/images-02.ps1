# Crops raw captures for lesson 2 and paints over the profile photo, plan badge and private notebooks.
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
$me    = @(8, 6, 148, 52, 590, 60)
$left  = @(60, 185, 292, 142, 200, 340)
$mid   = @(409, 185, 292, 142, 550, 340)
$right = @(759, 185, 292, 142, 900, 340)
Save-Shot 'nmt4ly' '01-site'   @(0, 0, 1085, 640)    @()
Save-Shot '8l3v45' '02-home'   @(0, 0, 1100, 360)    @($me, $left, $mid, $right)
Save-Shot 'atyfkc' '03-name'   @(380, 0, 720, 400)   @()
Save-Shot 'atyfkc' '04-tour'   @(0, 0, 1100, 760)    (, $me)
Save-Shot 'atyfkc' '05-plus'   @(380, 60, 720, 300)  @()
Save-Shot 'yibz5v' '06-kinds'  @(200, 134, 700, 492) @()
Save-Shot '45g5ft' '07-paste'  @(239, 148, 622, 465) @()
Save-Shot 'fcp5hz' '08-result' @(290, 64, 800, 690)  @()
Save-Shot '1mfgqx' '09-back'   @(0, 0, 1100, 360)    @($me, $left, $right)
