Add-Type -AssemblyName System.Drawing

$root = "C:\Users\Роман\.gemini\antigravity\scratch\dikiy-zapad\art-vk-archive"
$idxDir = Join-Path $root "index"
New-Item -ItemType Directory -Force -Path $idxDir | Out-Null

function Make-Sheet {
  param(
    [string]$OutName,
    [array]$Entries, # @{ Path = ...; Label = ... }
    [int]$Cols = 6,
    [int]$CellW = 300,
    [int]$CellH = 200
  )
  if ($Entries.Count -eq 0) { return }
  $rows = [math]::Ceiling($Entries.Count / $Cols)
  $bmp = New-Object System.Drawing.Bitmap ($Cols * $CellW), ($rows * $CellH)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.Clear([System.Drawing.Color]::FromArgb(255, 36, 40, 44))
  $font = New-Object System.Drawing.Font("Arial", 11, [System.Drawing.FontStyle]::Bold)
  $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(215, 0, 0, 0))
  $fgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 238, 120))
  $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 70, 78, 86), 1)

  for ($i = 0; $i -lt $Entries.Count; $i++) {
    $e = $Entries[$i]
    $col = $i % $Cols
    $row = [math]::Floor($i / $Cols)
    $x = $col * $CellW
    $y = $row * $CellH
    $g.DrawRectangle($borderPen, $x, $y, $CellW - 1, $CellH - 1)
    if (Test-Path $e.Path) {
      try {
        $img = [System.Drawing.Image]::FromFile($e.Path)
        $scale = [math]::Min(($CellW - 6) / $img.Width, ($CellH - 22) / $img.Height)
        $dw = [int]($img.Width * $scale)
        $dh = [int]($img.Height * $scale)
        $dx = $x + [int](($CellW - $dw) / 2)
        $dy = $y + 20 + [int](($CellH - 22 - $dh) / 2)
        $g.DrawImage($img, $dx, $dy, $dw, $dh)
        $img.Dispose()
      } catch {
        # skip corrupt image
      }
    }
    $g.FillRectangle($bgBrush, $x + 1, $y + 1, $CellW - 2, 18)
    $g.DrawString($e.Label, $font, $fgBrush, ($x + 4), ($y + 1))
  }

  $outPath = Join-Path $idxDir $OutName
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $font.Dispose(); $bgBrush.Dispose(); $fgBrush.Dispose(); $borderPen.Dispose(); $g.Dispose(); $bmp.Dispose()
  Write-Output "Saved $outPath ($($Entries.Count) items)"
}

# Helper to chunk folder files into sheets of 36
function Sheet-Folder {
  param([string]$Folder, [string]$Prefix, [int]$Chunk = 36, [int]$Cols = 6, [int]$CellW = 300, [int]$CellH = 200)
  $dir = Join-Path $root $Folder
  if (!(Test-Path $dir)) { return }
  $files = Get-ChildItem $dir -Filter "*.jpg" | Sort-Object Name
  $part = 1
  for ($i = 0; $i -lt $files.Count; $i += $Chunk) {
    $slice = $files[$i..([math]::Min($i + $Chunk - 1, $files.Count - 1))]
    $entries = $slice | ForEach-Object { @{ Path = $_.FullName; Label = "$Prefix #$($_.BaseName)" } }
    Make-Sheet -OutName "${Prefix}_${part}.png" -Entries $entries -Cols $Cols -CellW $CellW -CellH $CellH
    $part++
  }
}

Sheet-Folder -Folder "crops" -Prefix "crops" -Chunk 35 -Cols 5 -CellW 340 -CellH 215
Sheet-Folder -Folder "animals" -Prefix "animals" -Chunk 30 -Cols 5 -CellW 340 -CellH 215
Sheet-Folder -Folder "trees" -Prefix "trees" -Chunk 30 -Cols 5 -CellW 340 -CellH 215

# Buildings: first 2 photos of each album
$bDir = Join-Path $root "buildings"
$bEntries = @()
Get-ChildItem $bDir -Directory | Sort-Object Name | ForEach-Object {
  $k = $_.Name
  $imgs = Get-ChildItem $_.FullName -Filter "*.jpg" | Sort-Object Name | Select-Object -First 2
  foreach ($im in $imgs) {
    $bEntries += @{ Path = $im.FullName; Label = "$k #$($im.BaseName)" }
  }
}
$half = [math]::Ceiling($bEntries.Count / 2)
Make-Sheet -OutName "buildings_1.png" -Entries $bEntries[0..($half - 1)] -Cols 5 -CellW 320 -CellH 210
Make-Sheet -OutName "buildings_2.png" -Entries $bEntries[$half..($bEntries.Count - 1)] -Cols 5 -CellW 320 -CellH 210

# Traps, butterflies, ice, wallpapers, ui_help
$misc = @()
foreach ($sub in @("traps", "butterflies", "ice")) {
  $d = Join-Path $root $sub
  if (Test-Path $d) {
    Get-ChildItem $d -Filter "*.jpg" | Sort-Object Name | Select-Object -First 12 | ForEach-Object {
      $misc += @{ Path = $_.FullName; Label = "$sub #$($_.BaseName)" }
    }
  }
}
Make-Sheet -OutName "traps_bf_ice.png" -Entries $misc -Cols 6 -CellW 280 -CellH 190

$uiWp = @()
foreach ($sub in @("wallpapers", "ui_help")) {
  $d = Join-Path $root $sub
  if (Test-Path $d) {
    Get-ChildItem $d -Filter "*.jpg" | Sort-Object Name | Select-Object -First 22 | ForEach-Object {
      $uiWp += @{ Path = $_.FullName; Label = "$sub #$($_.BaseName)" }
    }
  }
}
Make-Sheet -OutName "wp_ui.png" -Entries $uiWp -Cols 5 -CellW 320 -CellH 205
