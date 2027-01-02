<# :
@echo off
set "SELF=%~f0"
powershell -NoProfile -Command "iex (Get-Content -LiteralPath $env:SELF -Encoding UTF8 -Raw)"
pause
exit /b
#>
# Открывает в браузере официальные ссылки Sonniss GDC, ждёт окончания загрузки
# и собирает из архивов только оружие в sonniss-guns.zip. Сами архивы не трогает.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$base = 'https://downloads.sonniss.com/'
$list = @(
  @{ n = 'Sonniss.com - GDC 2020 - Game Audio Bundle Part3of14';  w = 'АК-74, 3,39 ГБ' },
  @{ n = 'Sonniss.com-GDC2024-GameAudioBundle1of9';               w = 'СВД и Сайга-12, 2,72 ГБ' },
  @{ n = 'Sonniss.com - GDC 2016- Game Audio Bundle Part 3of6';   w = 'MP5 и АКМ, 1,91 ГБ' },
  @{ n = 'Sonniss.com - GDC 2020 - Game Audio Bundle Part4of14';  w = 'Мосинка, 3,57 ГБ' },
  @{ n = 'Sonniss.com - GDC 2016- Game Audio Bundle Part 4of6';   w = 'винтовка с глушителем и ленточный пулемёт, 2,2 ГБ' }
)
$want = '(?i)(\bAK|AKM|AKS|SVD|Dragunov|Saiga|Mosin|MP-?5|FLYSOUND|Dramatic Cat|HK416|Glock|gun|rifle|pistol|weapon|bullet|ricochet|firearm|De.?Lisle|TRG|silenc|suppress|punch|body|flesh|L7A2|GPMG)'

# папка загрузок: из переменной SONNISS_DIR, из настроек Windows или обычная
$dir = $env:SONNISS_DIR
if (-not $dir) {
  try { $dir = [Environment]::ExpandEnvironmentVariables((Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders').'{374DE290-123F-4565-9164-39C4925E467B}') } catch { }
}
if (-not $dir -or -not (Test-Path -LiteralPath $dir)) { $dir = Join-Path $env:USERPROFILE 'Downloads' }

function Find-Zip($n) {
  # недокачанный архив не открывается: его оглавление лежит в самом конце файла
  foreach ($f in @(Get-ChildItem -LiteralPath $dir -File | Where-Object { $_.Extension -eq '.zip' -and $_.Name.Replace('%20', ' ').StartsWith($n) })) {
    try { $z = [IO.Compression.ZipFile]::OpenRead($f.FullName); $c = $z.Entries.Count; $z.Dispose(); if ($c) { return $f.FullName } } catch { }
  }
}

Write-Host "Папка загрузок: $dir"
Write-Host 'Нужно около 15 ГБ свободного места. Если браузер качает в другую папку, перенеси архивы сюда.'
foreach ($p in $list) {
  if (Find-Zip $p.n) { Write-Host "Уже скачан: $($p.w)" }
  else {
    Write-Host "Открываю в браузере: $($p.w)"
    if (-not $env:SONNISS_TEST) { Start-Process ($base + $p.n.Replace(' ', '%20') + '.zip'); Start-Sleep 3 }
  }
}
Write-Host 'Жду конца загрузки. Окно не закрывай. Если закроется, запусти скрипт ещё раз после загрузки.'

$out = Join-Path $dir 'sonniss-guns'
New-Item -ItemType Directory -Force -Path $out | Out-Null
$todo = @($list); $i = 0; $total = 0
while ($todo.Count) {
  $left = @()
  foreach ($p in $todo) {
    $f = Find-Zip $p.n
    if (-not $f) { $left += $p; continue }
    Write-Host "Разбираю: $($p.w)"
    $i++; $n = 0
    $tag = ($p.n -replace '.*GDC ?(\d{4}).*?(\d+)of\d+$', '$1-$2')
    $z = [IO.Compression.ZipFile]::OpenRead($f)
    try {
      [IO.File]::WriteAllLines((Join-Path $out "list-$tag.txt"), [string[]]@($z.Entries | ForEach-Object { "$($_.Length)`t$($_.FullName)" }))
      foreach ($e in $z.Entries) {
        if (-not $e.Length -or $e.FullName -match '__MACOSX' -or $e.FullName -notmatch $want) { continue }
        if ($e.Name -notmatch '(?i)\.(wav|aif|aiff|flac|mp3|ogg|pdf|txt)$') { continue }
        $n++
        $name = $e.Name -replace '[^\w\-. ()]', '_'
        if ($name.Length -gt 110) { $name = $name.Substring($name.Length - 110) }
        [IO.Compression.ZipFileExtensions]::ExtractToFile($e, (Join-Path $out ("{0}-{1:d3} {2}" -f $tag, $n, $name)), $true)
      }
    } finally { $z.Dispose() }
    $total += $n
    Write-Host "  файлов с оружием: $n"
  }
  $todo = @($left)
  if ($todo.Count) { Start-Sleep 10 }
}
$zip = Join-Path $dir 'sonniss-guns.zip'
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip }
[IO.Compression.ZipFile]::CreateFromDirectory($out, $zip)
Write-Host ("Готово: {0}, файлов {1}, {2:n0} МБ. Этот файл перенеси на свой компьютер в Загрузки." -f $zip, $total, ((Get-Item -LiteralPath $zip).Length / 1MB))
