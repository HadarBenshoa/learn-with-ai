# Crops raw captures for lesson 7 and paints over the profile photo, plan badge and private notebooks.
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
Save-Shot 'yp6gax' '01-studio'   @(12, 200, 560, 300) @()
Save-Shot '53n4su' '02-cards'    @(110, 80, 880, 601) @()
Save-Shot 'ed5h6y' '03-question' @(12, 215, 424, 480) @()
Save-Shot '3zqe86' '04-answer'   @(12, 215, 424, 535) @()
Save-Shot '5dv3xa' '05-piles'    @(12, 215, 424, 300) @()
Save-Shot 'p6bs2y' '06-explain'  @(12, 64, 845, 690) @()
Save-Shot 'fq28o5' '07-quiz'     @(103, 37, 894, 687) @()
Save-Shot 'bw5ui8' '08-wrong'    @(12, 210, 424, 480) @()
Save-Shot 'orm6vk' '09-right'    @(12, 210, 424, 480) @()
Save-Shot 'r27jco' '10-score'    @(12, 210, 424, 480) @()
Save-Shot 'ikiauu' '11-again'    @(12, 375, 424, 305) @()
