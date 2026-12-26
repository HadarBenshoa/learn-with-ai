# Crops raw captures. The side rail and profile photo stay outside every crop.
param([Parameter(Mandatory)][string]$Raw, [Parameter(Mandatory)][string]$Out)
Add-Type -AssemblyName System.Drawing
function Save-Shot($src, $name, $x, $y, $w, $h) {
  $file = Get-ChildItem $Raw -Filter "*-$src.jpg" | Select-Object -First 1
  if (-not $file) { throw "missing capture $src" }
  $img = New-Object Drawing.Bitmap $file.FullName
  $cut = $img.Clone((New-Object Drawing.Rectangle $x, $y, $w, $h), [Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $cut.Save((Join-Path $Out "$name.png"), [Drawing.Imaging.ImageFormat]::Png)
  "$name $($img.Width)x$($img.Height) -> $($cut.Width)x$($cut.Height)"
  $cut.Dispose(); $img.Dispose()
}
Save-Shot '7q92i1' '01-chat'    160 110 730 640
Save-Shot 'hid96x' '02-teacher' 160 110 730 400
Save-Shot '3yktwk' '03-request' 180 290 690 180
Save-Shot 'l0ehjj' '04-example' 160 10 730 400
Save-Shot '9hcuct' '05-source'  160 10 730 290
