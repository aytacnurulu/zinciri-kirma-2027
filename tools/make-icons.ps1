# Generates PNG app icons (run once: powershell -File tools/make-icons.ps1)
Add-Type -AssemblyName System.Drawing
$out = Join-Path $PSScriptRoot '..\assets\icons'
function New-Icon($size, $file, $pad) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.ColorTranslator]::FromHtml('#FAF8F3'))
  $ink = [System.Drawing.ColorTranslator]::FromHtml('#23201E')
  $pen = New-Object System.Drawing.Pen $ink, ($size * 0.045)
  $pen.LineJoin = 'Round'
  $a = ($size / 2 - $pad) * 0.95
  $pts = @()
  for ($i = 0; $i -le 360; $i++) {
    $t = [Math]::PI / 2 + 2 * [Math]::PI * $i / 360
    $s = [Math]::Sin($t); $c = [Math]::Cos($t); $d = 1 + $s * $s
    $pts += New-Object System.Drawing.PointF ([single]($size / 2 + $a * $c / $d)), ([single]($size / 2 + 1.3 * $a * $s * $c / $d))
  }
  $g.DrawPolygon($pen, $pts)
  $r = $size * 0.11
  $amber = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#D97706'))
  $g.FillEllipse($amber, $size / 2 - $r, $size / 2 - $r, 2 * $r, 2 * $r)
  $g.DrawEllipse($pen, $size / 2 - $r, $size / 2 - $r, 2 * $r, 2 * $r)
  $bmp.Save((Join-Path $out $file), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}
New-Icon 192 'icon-192.png' 14
New-Icon 512 'icon-512.png' 36
New-Icon 512 'icon-maskable-512.png' 90
New-Icon 180 'apple-touch-icon.png' 14
