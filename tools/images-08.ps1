# Crops raw captures for lesson 8 and paints over the profile photo, plan badge and private notebooks.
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
Save-Shot 'k67aoz' '01-screen' @(180, 0, 920, 480) @()
Save-Shot 'f5me2h' '02-temp'   @(0, 0, 460, 200) @()
Save-Shot '4t8uo1' '03-weak'   @(160, 110, 740, 470) @()
Save-Shot 'ayrlnj' '04-good'   @(160, 14, 740, 420) @()
Save-Shot '5a6ybj' '05-parts'  @(180, 578, 700, 150) @()
Save-Shot 'elv8qt' '06-table'  @(160, 14, 740, 420) @()
Save-Shot 'bhn79k' '07-ask'    @(160, 14, 740, 320) @()
Save-Shot 'lw7zsh' '08-edit'   @(160, 14, 740, 320) @()
Save-Shot 'wvr5u7' '09-menu'   @(160, 84, 740, 260) @()
Save-Shot 'c7awsu' '10-plus'   @(440, 310, 440, 350) @()
