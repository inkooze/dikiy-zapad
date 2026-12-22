Add-Type -AssemblyName System.Drawing
$root = "C:\Users\Роман\.gemini\antigravity\scratch\dikiy-zapad"
$items = @()
$vkDir = Join-Path $root "public\assets\vk"
$sqDir = Join-Path $root "public\assets\ui\sq"

$vkList = @(
  "avatar_cowboy_clean.png","avatar_ranger_clean.png","avatar_cowgirl_vk.png",
  "tree_apple_s4.png","tree_cherry_s4.png","tree_pear_s4.png","tree_peach_s4.png",
  "tree_apricot_s4.png","tree_orange_s4.png","tree_walnut_s4.png","tree_plum_s4.png","tree_lemon_s4.png",
  "tree_apple_s1.png","tree_cherry_s1.png",
  "obs_wild_pine.png","obs_wild_pine_snow.png","obs_wild_oak.png","obs_wild_berry.png","obs_wild_mushroom.png",
  "bldg_ranger.png","bldg_workshop.png"
)
foreach ($f in $vkList) {
  $p = Join-Path $vkDir $f
  if (Test-Path $p) { $items += @{ label = $f; path = $p } }
}
Get-ChildItem $sqDir -Filter "*.png" | Sort-Object Name | ForEach-Object {
  $items += @{ label = "sq/$($_.Name)"; path = $_.FullName }
}

$cols = 8; $tw = 140; $th = 135
$rows = [Math]::Ceiling($items.Count / $cols)
$bmp = New-Object System.Drawing.Bitmap ($cols*$tw), ($rows*$th)
$g = [System.Drawing.Graphics]::FromImage($bmp)
# Checker-ish meadow-contrast mauve background to catch white pedestals & green halos immediately!
for ($r=0; $r -lt $rows; $r++) {
  for ($c=0; $c -lt $cols; $c++) {
    $col = if (($r+$c) % 2 -eq 0) { [System.Drawing.Color]::FromArgb(165, 130, 195) } else { [System.Drawing.Color]::FromArgb(145, 110, 175) }
    $br = New-Object System.Drawing.SolidBrush($col)
    $g.FillRectangle($br, $c*$tw, $r*$th, $tw, $th)
    $br.Dispose()
  }
}
$font = New-Object System.Drawing.Font("Arial", 7.5, [System.Drawing.FontStyle]::Bold)
for ($i=0; $i -lt $items.Count; $i++) {
  $x = ($i % $cols)*$tw; $y = [Math]::Floor($i/$cols)*$th
  try {
    $img = [System.Drawing.Image]::FromFile($items[$i].path)
    $sc = [Math]::Min(($tw - 14)/$img.Width, ($th - 30)/$img.Height)
    $dw = [Math]::Max(1, [int]($img.Width*$sc)); $dh = [Math]::Max(1, [int]($img.Height*$sc))
    $g.DrawImage($img, $x+[int](($tw-$dw)/2), $y+22+[int](($th-28-$dh)/2), $dw, $dh)
    $img.Dispose()
  } catch {}
  $g.DrawString($items[$i].label, $font, [System.Drawing.Brushes]::White, $x+3, $y+4)
}
$out = Join-Path $root "art-vk-archive\index\v4_extracted_check.png"
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Host "Saved $out ($($items.Count) assets)"
