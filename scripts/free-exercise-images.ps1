# Tải hình free-exercise-db theo commit cố định, thu về cạnh dài 600 px, JPEG 75, lưu vào assets/free-exercise-db/.
# Chạy một lần (đã commit kết quả): powershell -File scripts/free-exercise-images.ps1
# Sau đó chạy node scripts/free-exercise-map.mjs để sinh bảng require.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$commit = '1970b4a8326c2e2f65d289aca7f9b7420fddf48e'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'assets/free-exercise-db'
$tmp = Join-Path ([IO.Path]::GetTempPath()) 'free-exercise-db'
New-Item -ItemType Directory -Force $tmp | Out-Null

$encoder = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$params = New-Object Drawing.Imaging.EncoderParameters 1
$params.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), 75L

$data = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'data/free-exercise-db/exercises.json') | ConvertFrom-Json
foreach ($e in $data) {
  if ($e.category -eq 'stretching') { continue }
  foreach ($img in $e.images) {
    $dest = Join-Path $out $img
    if (Test-Path $dest) { continue }
    $src = Join-Path $tmp ($img -replace '/', '_')
    for ($try = 1; -not (Test-Path $src); $try++) {
      # Tải vào file tạm rồi đổi tên, để lần lỗi mạng không để lại file dở.
      try {
        Invoke-WebRequest -UseBasicParsing "https://raw.githubusercontent.com/yuhonas/free-exercise-db/$commit/exercises/$img" -OutFile "$src.part"
        Move-Item "$src.part" $src
      } catch {
        if ($try -ge 5) { throw }
        Start-Sleep -Seconds (2 * $try)
      }
    }
    $bmp = [Drawing.Image]::FromFile($src)
    try {
      $scale = [Math]::Min(1.0, 600.0 / [Math]::Max($bmp.Width, $bmp.Height))
      $w = [int][Math]::Round($bmp.Width * $scale); $h = [int][Math]::Round($bmp.Height * $scale)
      $small = New-Object Drawing.Bitmap $w, $h
      $g = [Drawing.Graphics]::FromImage($small)
      $g.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($bmp, 0, 0, $w, $h)
      $g.Dispose()
      New-Item -ItemType Directory -Force (Split-Path -Parent $dest) | Out-Null
      $small.Save($dest, $encoder, $params)
      $small.Dispose()
    } finally { $bmp.Dispose() }
  }
}
Write-Host 'Xong'
