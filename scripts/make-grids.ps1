Add-Type -AssemblyName System.Drawing
$proj = "C:\Users\Роман\.gemini\antigravity\scratch\dikiy-zapad"
$gridDir = "$proj\art-originals\grids"

function Make-Grid($srcPath, $outName) {
  $src = [System.Drawing.Image]::FromFile($srcPath)
  $bmp = New-Object System.Drawing.Bitmap($src.Width, $src.Height)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.DrawImage($src, 0, 0, $src.Width, $src.Height)

  $penMajor = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(170, 255, 0, 128), 1)
  $penMinor = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(80, 0, 255, 255), 1)
  $font = New-Object System.Drawing.Font("Arial", 9, [System.Drawing.FontStyle]::Bold)
  $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 0, 0, 0))
  $fgBrush = [System.Drawing.Brushes]::Yellow

  for ($x = 0; $x -lt $src.Width; $x += 25) {
    $pen = if ($x % 50 -eq 0) { $penMajor } else { $penMinor }
    $g.DrawLine($pen, $x, 0, $x, $src.Height)
    if ($x % 50 -eq 0) {
      $g.FillRectangle($bgBrush, $x + 1, 1, 28, 13)
      $g.DrawString("$x", $font, $fgBrush, $x + 1, 0)
    }
  }
  for ($y = 0; $y -lt $src.Height; $y += 25) {
    $pen = if ($y % 50 -eq 0) { $penMajor } else { $penMinor }
    $g.DrawLine($pen, 0, $y, $src.Width, $y)
    if ($y % 50 -eq 0) {
      $g.FillRectangle($bgBrush, 1, $y + 1, 28, 13)
      $g.DrawString("$y", $font, $fgBrush, 1, $y)
    }
  }

  $bmp.Save("$gridDir\$outName", [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
  $src.Dispose()
}

$files = @(
  @("$proj\art-originals\user\s01_town.png", "s01_town.png"),
  @("$proj\art-originals\user\s04_ranch_lvl63.png", "s04_ranch_lvl63.png"),
  @("$proj\art-originals\user\s05_homestead.png", "s05_homestead.png"),
  @("$proj\art-originals\user\s06_wolf_lvl1.png", "s06_wolf_lvl1.png"),
  @("$proj\art-originals\user\s08_masha_dialog.png", "s08_masha_dialog.png"),
  @("$proj\art-originals\user\s09_winter_banner.png", "s09_winter_banner.png"),
  @("$proj\art-originals\user\s11_statues_ice.png", "s11_statues_ice.png"),
  @("$proj\art-originals\vk\vk_ranch.png", "vk_ranch.png"),
  @("$proj\art-originals\vk\vk_witch.png", "vk_witch.png"),
  @("$proj\art-originals\vk\vk_doghouse.png", "vk_doghouse.png"),
  @("$proj\art-originals\vk\vk_rodent.png", "vk_rodent.png"),
  @("$proj\art-originals\vk\vk_dog_avatar.png", "vk_dog_avatar.png"),
  @("$proj\art-originals\vk\vk_potions.png", "vk_potions.png"),
  @("$proj\art-originals\vk\vk_flowers.png", "vk_flowers.png"),
  @("$proj\art-originals\vk\vk_lapland.png", "vk_lapland.png"),
  @("$proj\art-originals\vk\vk_cowshed.png", "vk_cowshed.png"),
  @("$proj\art-originals\vk\vk_masha_cowboy.png", "vk_masha_cowboy.png")
)
foreach ($f in $files) {
  Make-Grid $f[0] $f[1]
}
Write-Output "Generated $($files.Count) gridded reference sheets."
