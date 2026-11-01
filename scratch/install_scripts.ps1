$ErrorActionPreference = "Stop"

$srcRoot = Split-Path -Parent $PSScriptRoot
$destCandidates = Get-ChildItem -Path "C:\Program Files\Adobe\Adobe Illustrator*\Presets\*\Scripts" -Directory -ErrorAction SilentlyContinue
if (-not $destCandidates) {
    throw "Nenhuma pasta Presets\*\Scripts do Adobe Illustrator encontrada."
}
$dest = $destCandidates[-1].FullName

$scripts = @(
    (Join-Path $srcRoot "BENTO GRID\src\BENTOGRID.jsx"),
    (Join-Path $srcRoot "COLOR SHUFFLER\src\Color-Shuffler.jsx"),
    (Join-Path $srcRoot "GRIDS\src\Universal Grid Brockmann.jsx"),
    (Join-Path $srcRoot "HALFTONE\src\Halftone.jsx"),
    (Join-Path $srcRoot "MARGENS\src\Guias-de-Margem.jsx"),
    (Join-Path $srcRoot "QR ILUSTRATOR\src\gerador_qr_illustrator.jsx"),
    (Join-Path $srcRoot "TEXTO BLOCADO\src\BLOCK TEXT.jsx"),
    (Join-Path $srcRoot "NUVEM DE PALAVRAS\src\Nuvem-de-Palavras.jsx")
)

Write-Host "Instalando scripts no Adobe Illustrator ($dest)..." -ForegroundColor Cyan

foreach ($s in $scripts) {
    if (Test-Path $s) {
        Copy-Item -Path $s -Destination $dest -Force
        Write-Host "  ✔ Copiado: $(Split-Path $s -Leaf)" -ForegroundColor Green
    } else {
        Write-Warning "  ✖ Nao encontrado: $s"
    }
}

Write-Host "`nConcluido! Todos os scripts foram copiados com sucesso." -ForegroundColor Green
Start-Sleep -Seconds 2
