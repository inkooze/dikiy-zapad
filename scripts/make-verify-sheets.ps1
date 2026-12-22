Add-Type -AssemblyName System.Drawing

$vkDir = "C:\Users\Роман\.gemini\antigravity\scratch\dikiy-zapad\public\assets\vk"
$iconDir = "C:\Users\Роман\.gemini\antigravity\scratch\dikiy-zapad\public\assets\icons"
$outDir = "C:\Users\Роман\.gemini\antigravity\scratch\dikiy-zapad\art-vk-archive"

function Make-AuditSheet {
  param([string]$OutName, [array]$Files, [int]$Cols = 6, [int]$CellW = 190, [int]$CellH = 145)
  if ($Files.Count -eq 0) { return }
  $rows = [math]::Ceiling($Files.Count / $Cols)
  $bmp = New-Object System.Drawing.Bitmap ($Cols * $CellW), ($rows * $CellH)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $green = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 103, 184, 25))
  $snow  = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 232, 242, 249))
  $labelBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 0, 0, 0))
  $labelFg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 240, 120))
  $font = New-Object System.Drawing.Font("Arial", 8.5, [System.Drawing.FontStyle]::Bold)
  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 45, 50, 55), 1)

  for ($i = 0; $i -lt $Files.Count; $i++) {
    $f = $Files[$i]
    $col = $i % $Cols; $row = [math]::Floor($i / $Cols)
    $x = $col * $CellW; $y = $row * $CellH
    $g.FillRectangle($green, $x, $y, [int]($CellW / 2), $CellH)
    $g.FillRectangle($snow, $x + [int]($CellW / 2), $y, [int]($CellW - [int]($CellW / 2)), $CellH)
    $g.DrawRectangle($pen, $x, $y, $CellW - 1, $CellH - 1)
    if (Test-Path $f.FullName) {
      $img = [System.Drawing.Image]::FromFile($f.FullName)
      $sc = [math]::Min(($CellW - 12) / $img.Width, ($CellH - 26) / $img.Height)
      $dw = [int]($img.Width * $sc); $dh = [int]($img.Height * $sc)
      $dx = $x + [int](($CellW - $dw) / 2); $dy = $y + 18 + [int](($CellH - 22 - $dh) / 2)
      $g.DrawImage($img, $dx, $dy, $dw, $dh)
      $img.Dispose()
    }
    $g.FillRectangle($labelBg, $x + 1, $y + 1, $CellW - 2, 16)
    $g.DrawString($f.BaseName, $font, $labelFg, $x + 4, $y + 1)
  }
  $p = Join-Path $outDir $OutName
  $bmp.Save($p, [System.Drawing.Imaging.ImageFormat]::Png)
  $green.Dispose(); $snow.Dispose(); $labelBg.Dispose(); $labelFg.Dispose(); $font.Dispose(); $pen.Dispose(); $g.Dispose(); $bmp.Dispose()
  Write-Output "Saved $p ($($Files.Count) sprites)"
}

$bldgs = Get-ChildItem $vkDir -Filter "bldg_*.png" | Sort-Object Name
Make-AuditSheet -OutName "verify_buildings.png" -Files $bldgs -Cols 5 -CellW 220 -CellH 165

$crops = Get-ChildItem $vkDir -Filter "crop_*_s4.png" | Sort-Object Name
$cropIcons = Get-ChildItem $iconDir -Filter "crop_*.png" | Sort-Object Name
Make-AuditSheet -OutName "verify_crops.png" -Files ($crops + $cropIcons) -Cols 6 -CellW 175 -CellH 130

$anis = Get-ChildItem $vkDir -Filter "ani_*.png" | Sort-Object Name
Make-AuditSheet -OutName "verify_animals_stages.png" -Files $anis -Cols 8 -CellW 145 -CellH 115

$trees = Get-ChildItem $vkDir -Filter "tree_*.png" | Sort-Object Name
$misc = Get-ChildItem $vkDir | Where-Object { $_.Name -match '^(pred_|avatar_|grass_)' } | Sort-Object Name
Make-AuditSheet -OutName "verify_trees_ui.png" -Files ($trees + $misc) -Cols 6 -CellW 175 -CellH 145
