@echo off
chcp 65001 >nul
title Postkontor
cd /d "%~dp0"
echo.
echo   Postkontor wird gestartet ...
echo.
set "NPM=npm"
if exist "C:\Program Files\nodejs\npm.cmd" set "NPM=C:\Program Files\nodejs\npm.cmd"
if not exist "node_modules\electron\dist\electron.exe" (
  echo   Erster Start: Programmteile werden geladen. Das dauert ein paar Minuten.
  call "%NPM%" install --no-audit --no-fund > installation-protokoll.txt 2>&1
  if errorlevel 1 (
    echo   Fehler beim Laden. Details stehen in installation-protokoll.txt
    pause
    exit /b 1
  )
)
start "" "node_modules\electron\dist\electron.exe" .
exit /b 0
