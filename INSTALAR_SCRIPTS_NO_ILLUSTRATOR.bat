@echo off
chcp 65001 >nul
title Instalador de Scripts — Adobe Illustrator

:: 1. Verificação e Auto-Elevação de Privilégios (UAC)
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Solicitando permissão de Administrador do Windows...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process cmd -ArgumentList '/c \"\"%~f0\"\"' -Verb RunAs"
    exit /b
)

echo ======================================================================
echo    INSTALADOR DE SCRIPTS — ADOBE ILLUSTRATOR
echo ======================================================================
echo.

set "SRC_ROOT=%~dp0"
if "%SRC_ROOT:~-1%"=="\" set "SRC_ROOT=%SRC_ROOT:~0,-1%"

set "DEST="
for /d %%I in ("C:\Program Files\Adobe\Adobe Illustrator*") do (
    for /d %%L in ("%%~I\Presets\*") do (
        if exist "%%~L\Scripts" (
            set "DEST=%%~L\Scripts"
        )
    )
)

if "%DEST%"=="" (
    echo [ERRO] Nenhuma pasta Presets\*\Scripts do Adobe Illustrator encontrada em:
    echo        "C:\Program Files\Adobe\Adobe Illustrator*"
    echo.
    pause
    exit /b 1
)

echo Copiando os 8 scripts para a pasta do Illustrator...
echo Origem : "%SRC_ROOT%"
echo Destino: "%DEST%"
echo.

copy /Y "%SRC_ROOT%\BENTO GRID\src\BENTOGRID.jsx" "%DEST%\" >nul
if %errorlevel% equ 0 (echo   [OK] BENTOGRID.jsx) else (echo   [FALHA] BENTOGRID.jsx)

copy /Y "%SRC_ROOT%\COLOR SHUFFLER\src\Color-Shuffler.jsx" "%DEST%\" >nul
if %errorlevel% equ 0 (echo   [OK] Color-Shuffler.jsx) else (echo   [FALHA] Color-Shuffler.jsx)

copy /Y "%SRC_ROOT%\GRIDS\src\Universal Grid Brockmann.jsx" "%DEST%\" >nul
if %errorlevel% equ 0 (echo   [OK] Universal Grid Brockmann.jsx) else (echo   [FALHA] Universal Grid Brockmann.jsx)

copy /Y "%SRC_ROOT%\HALFTONE\src\Halftone.jsx" "%DEST%\" >nul
if %errorlevel% equ 0 (echo   [OK] Halftone.jsx) else (echo   [FALHA] Halftone.jsx)

copy /Y "%SRC_ROOT%\MARGENS\src\Guias-de-Margem.jsx" "%DEST%\" >nul
if %errorlevel% equ 0 (echo   [OK] Guias-de-Margem.jsx) else (echo   [FALHA] Guias-de-Margem.jsx)

copy /Y "%SRC_ROOT%\QR ILUSTRATOR\src\gerador_qr_illustrator.jsx" "%DEST%\" >nul
if %errorlevel% equ 0 (echo   [OK] gerador_qr_illustrator.jsx) else (echo   [FALHA] gerador_qr_illustrator.jsx)

copy /Y "%SRC_ROOT%\TEXTO BLOCADO\src\BLOCK TEXT.jsx" "%DEST%\" >nul
if %errorlevel% equ 0 (echo   [OK] BLOCK TEXT.jsx) else (echo   [FALHA] BLOCK TEXT.jsx)

copy /Y "%SRC_ROOT%\NUVEM DE PALAVRAS\src\Nuvem-de-Palavras.jsx" "%DEST%\" >nul
if %errorlevel% equ 0 (echo   [OK] Nuvem-de-Palavras.jsx) else (echo   [FALHA] Nuvem-de-Palavras.jsx)

echo.
echo ======================================================================
echo    ✓ SUCESSO! Todos os scripts foram instalados no Illustrator!
echo    Eles já aparecem no menu: Arquivo -^> Scripts
echo ======================================================================
echo.
timeout /t 5
