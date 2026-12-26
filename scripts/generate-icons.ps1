# Generates the PWA icon set (any, maskable, Apple touch, favicon) from the game's menu artwork.
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$bgPath = Join-Path $root 'assets\menu_bg.png'
$outDir = Join-Path $root 'assets\icons'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$pfc = New-Object System.Drawing.Text.PrivateFontCollection
$pfc.AddFontFile((Join-Path $root 'assets\fonts\MedievalSharp.ttf'))
$titleFamily = $pfc.Families[0]

function Make-Icon {
  param([int]$Size, [string]$OutFile)

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  $s = [single]$Size

  # Full-bleed art: square crop of the map table artwork focused on Europe.
  $bg = [System.Drawing.Image]::FromFile($bgPath)
  $src = New-Object System.Drawing.Rectangle(560, 0, 1530, 1530)
  $dest = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
  $g.DrawImage($bg, $dest, $src, [System.Drawing.GraphicsUnit]::Pixel)
  $bg.Dispose()

  # Warm dark wash + bottom vignette so the emblem reads at small sizes.
  $wash = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(64, 24, 13, 6))
  $g.FillRectangle($wash, 0, 0, $Size, $Size)
  $wash.Dispose()

  $fullRect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
  $vignette = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $fullRect,
    [System.Drawing.Color]::FromArgb(8, 10, 5, 2),
    [System.Drawing.Color]::FromArgb(165, 12, 6, 3),
    90.0
  )
  $g.FillRectangle($vignette, 0, 0, $Size, $Size)
  $vignette.Dispose()

  # Soft golden glow behind the medallion.
  $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glowPath.AddEllipse($s * 0.12, $s * 0.08, $s * 0.76, $s * 0.76)
  $glow = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
  $glow.CenterColor = [System.Drawing.Color]::FromArgb(105, 222, 168, 52)
  $glow.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 20, 10, 4))
  $g.FillPath($glow, $glowPath)
  $glow.Dispose()
  $glowPath.Dispose()

  $cx = $s * 0.5
  $cy = $s * 0.42
  $r = $s * 0.295

  # Drop shadow + medallion disc.
  $shadow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(120, 0, 0, 0))
  $g.FillEllipse($shadow, $cx - $r + $s * 0.008, $cy - $r + $s * 0.014, $r * 2, $r * 2)
  $shadow.Dispose()

  $discPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $discPath.AddEllipse($cx - $r, $cy - $r, $r * 2, $r * 2)
  $discFill = New-Object System.Drawing.Drawing2D.PathGradientBrush($discPath)
  $discFill.CenterColor = [System.Drawing.Color]::FromArgb(246, 54, 31, 16)
  $discFill.SurroundColors = @([System.Drawing.Color]::FromArgb(246, 24, 13, 7))
  $g.FillPath($discFill, $discPath)
  $discFill.Dispose()
  $discPath.Dispose()

  $outerPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 240, 198, 85), [single]([Math]::Max(2.0, $s * 0.022)))
  $g.DrawEllipse($outerPen, $cx - $r, $cy - $r, $r * 2, $r * 2)
  $outerPen.Dispose()
  $innerPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(210, 170, 116, 30), [single]([Math]::Max(1.0, $s * 0.008)))
  $g.DrawEllipse($innerPen, $cx - $r * 0.88, $cy - $r * 0.88, $r * 1.76, $r * 1.76)
  $innerPen.Dispose()

  # Crown silhouette.
  $crownPts = @(
    (New-Object System.Drawing.PointF(($s * 0.360), ($s * 0.585))),
    (New-Object System.Drawing.PointF(($s * 0.320), ($s * 0.375))),
    (New-Object System.Drawing.PointF(($s * 0.425), ($s * 0.455))),
    (New-Object System.Drawing.PointF(($s * 0.500), ($s * 0.305))),
    (New-Object System.Drawing.PointF(($s * 0.575), ($s * 0.455))),
    (New-Object System.Drawing.PointF(($s * 0.680), ($s * 0.375))),
    (New-Object System.Drawing.PointF(($s * 0.640), ($s * 0.585)))
  )

  $crownPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $crownPath.AddPolygon($crownPts)

  $crownRect = New-Object System.Drawing.RectangleF(($s * 0.30), ($s * 0.29), ($s * 0.40), ($s * 0.32))
  $crownFill = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $crownRect,
    [System.Drawing.Color]::FromArgb(255, 255, 241, 166),
    [System.Drawing.Color]::FromArgb(255, 196, 133, 21),
    90.0
  )
  $crownOutline = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 45, 24, 8), [single]([Math]::Max(1.5, $s * 0.012)))
  $crownOutline.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

  $g.FillPath($crownFill, $crownPath)
  $g.DrawPath($crownOutline, $crownPath)

  # Crown band.
  $bandRect = New-Object System.Drawing.RectangleF(($s * 0.342), ($s * 0.575), ($s * 0.316), ($s * 0.068))
  $bandPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $bandRadius = $s * 0.018
  $bandPath.AddArc($bandRect.X, $bandRect.Y, $bandRadius * 2, $bandRadius * 2, 180, 90)
  $bandPath.AddArc($bandRect.Right - $bandRadius * 2, $bandRect.Y, $bandRadius * 2, $bandRadius * 2, 270, 90)
  $bandPath.AddArc($bandRect.Right - $bandRadius * 2, $bandRect.Bottom - $bandRadius * 2, $bandRadius * 2, $bandRadius * 2, 0, 90)
  $bandPath.AddArc($bandRect.X, $bandRect.Bottom - $bandRadius * 2, $bandRadius * 2, $bandRadius * 2, 90, 90)
  $bandPath.CloseFigure()
  $bandFill = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $bandRect,
    [System.Drawing.Color]::FromArgb(255, 250, 216, 112),
    [System.Drawing.Color]::FromArgb(255, 168, 106, 16),
    90.0
  )
  $g.FillPath($bandFill, $bandPath)
  $g.DrawPath($crownOutline, $bandPath)
  $bandFill.Dispose()
  $bandPath.Dispose()

  # Jewels on the band.
  $jewels = @(
    @{ X = 0.403; Color = @(176, 36, 36) },
    @{ X = 0.500; Color = @(32, 122, 74) },
    @{ X = 0.597; Color = @(42, 88, 168) }
  )
  foreach ($j in $jewels) {
    $jr = $s * 0.0145
    $jx = $s * $j.X
    $jy = $s * 0.609
    $jb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, $j.Color[0], $j.Color[1], $j.Color[2]))
    $g.FillEllipse($jb, $jx - $jr, $jy - $jr, $jr * 2, $jr * 2)
    $g.DrawEllipse($crownOutline, $jx - $jr, $jy - $jr, $jr * 2, $jr * 2)
    $jb.Dispose()
  }

  # Pearl finials on the crown points.
  $pearls = @(
    @{ X = 0.320; Y = 0.375 },
    @{ X = 0.500; Y = 0.305 },
    @{ X = 0.680; Y = 0.375 }
  )
  $pearlBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 246, 198))
  foreach ($p in $pearls) {
    $pr = $s * 0.019
    $px = $s * $p.X
    $py = $s * $p.Y
    $g.FillEllipse($pearlBrush, $px - $pr, $py - $pr, $pr * 2, $pr * 2)
    $g.DrawEllipse($crownOutline, $px - $pr, $py - $pr, $pr * 2, $pr * 2)
  }
  $pearlBrush.Dispose()
  $crownFill.Dispose()
  $crownOutline.Dispose()
  $crownPath.Dispose()

  # Title lettering, fitted inside the safe zone and centered under the crest.
  $font = New-Object System.Drawing.Font($titleFamily, [single]($s * 0.074), [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
  $sf = New-Object System.Drawing.StringFormat([System.Drawing.StringFormat]::GenericTypographic)
  $textPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $textPath.AddString('CROWNS & CARDS', $titleFamily, 0, [single]($s * 0.074), (New-Object System.Drawing.PointF(0, 0)), $sf)
  $tb = $textPath.GetBounds()
  $scaleX = [Math]::Min(1.0, ($s * 0.44) / $tb.Width)
  $scaleY = [Math]::Min(1.0, ($s * 0.058) / $tb.Height)
  $scale = [Math]::Min($scaleX, $scaleY)

  $m1 = New-Object System.Drawing.Drawing2D.Matrix
  $m1.Translate(-($tb.X + $tb.Width / 2), -($tb.Y + $tb.Height / 2))
  $textPath.Transform($m1)
  $m2 = New-Object System.Drawing.Drawing2D.Matrix
  $m2.Scale([single]$scale, [single]$scale)
  $textPath.Transform($m2)
  $m3 = New-Object System.Drawing.Drawing2D.Matrix
  $m3.Translate([single]($s * 0.5), [single]($s * 0.805))
  $textPath.Transform($m3)
  $m1.Dispose(); $m2.Dispose(); $m3.Dispose()

  $textShadow = $textPath.Clone()
  $ms = New-Object System.Drawing.Drawing2D.Matrix
  $ms.Translate(0, [single]([Math]::Max(1.0, $s * 0.008)))
  $textShadow.Transform($ms)
  $ms.Dispose()
  $shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(210, 18, 9, 4))
  $g.FillPath($shadowBrush, $textShadow)
  $shadowBrush.Dispose()
  $textShadow.Dispose()

  $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 250, 224, 141))
  $g.FillPath($textBrush, $textPath)
  $textBrush.Dispose()
  $textPath.Dispose()
  $font.Dispose()
  $sf.Dispose()

  $g.Dispose()
  $bmp.Save($OutFile, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

Make-Icon -Size 192 -OutFile (Join-Path $outDir 'icon-192.png')
Make-Icon -Size 512 -OutFile (Join-Path $outDir 'icon-512.png')
Make-Icon -Size 192 -OutFile (Join-Path $outDir 'icon-maskable-192.png')
Make-Icon -Size 512 -OutFile (Join-Path $outDir 'icon-maskable-512.png')
Make-Icon -Size 180 -OutFile (Join-Path $outDir 'apple-touch-icon.png')
Make-Icon -Size 48 -OutFile (Join-Path $outDir 'favicon-48.png')
Make-Icon -Size 32 -OutFile (Join-Path $outDir 'favicon-32.png')

$pfc.Dispose()
Write-Output "Generated PWA icons in $outDir"
