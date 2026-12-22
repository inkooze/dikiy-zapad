Add-Type -AssemblyName System.Drawing
$root = "C:\Users\Роман\.gemini\antigravity\scratch\dikiy-zapad\art-vk-archive"
$idxDir = Join-Path $root "index"
New-Item -ItemType Directory -Force -Path $idxDir | Out-Null

function Make-Sheet([string]$folder, [string]$outName, [int]$cols = 5, [int]$tw = 260, [int]$th = 190) {
  $srcDir = Join-Path $root $folder
  if (-not (Test-Path $srcDir)) { return }
  $files = Get-ChildItem $srcDir -Filter "*.jpg" | Sort-Object Name | Where-Object { $_.Length -gt 2000 }
  if ($files.Count -eq 0) { return }
  $rows = [Math]::Ceiling($files.Count / $cols)
  $bmp = New-Object System.Drawing.Bitmap ($cols * $tw), ($rows * $th)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::FromArgb(30, 30, 30))
  $font = New-Object System.Drawing.Font("Arial", 13, [System.Drawing.FontStyle]::Bold)
  $bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 0, 0, 0))
  $fg = [System.Drawing.Brushes]::Yellow

  for ($i = 0; $i -lt $files.Count; $i++) {
    $c = $i % $cols
    $r = [Math]::Floor($i / $cols)
    $x = $c * $tw
    $y = $r * $th
    try {
      $img = [System.Drawing.Image]::FromFile($files[$i].FullName)
      $scale = [Math]::Min(($tw - 6) / $img.Width, ($th - 6) / $img.Height)
      $dw = [int]($img.Width * $scale)
      $dh = [int]($img.Height * $scale)
      $g.DrawImage($img, $x + [int](($tw - $dw)/2), $y + [int](($th - $dh)/2), $dw, $dh)
      $img.Dispose()
    } catch {}
    $label = "$($files[$i].BaseName)"
    $g.FillRectangle($bg, $x + 4, $y + 4, 46, 22)
    $g.DrawString($label, $font, $fg, $x + 7, $y + 5)
  }
  $outPath = Join-Path $idxDir $outName
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Jpeg)
  $g.Dispose(); $bmp.Dispose()
  Write-Host "Saved $outName ($($files.Count) thumbs)"
}

Make-Sheet "salon" "wave3_salon.jpg" 6 240 200
Make-Sheet "forest" "wave3_forest.jpg" 6 250 185
Make-Sheet "flowers" "wave3_flowers.jpg" 6 240 190
Make-Sheet "north" "wave3_north.jpg" 5 260 190
Make-Sheet "workshop" "wave3_workshop.jpg" 5 260 190
Make-Sheet "ui_help_full" "wave3_ui_help_full.jpg" 6 240 180
Make-Sheet "building_skins" "wave3_building_skins.jpg" 5 250 190
