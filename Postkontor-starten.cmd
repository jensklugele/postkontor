@echo off
chcp 65001 >nul
title Postkontor
cd /d "%~dp0"
rem Ist Postkontor richtig installiert, wird genau diese Fassung gestartet. Nie beide nebeneinander.
if exist "%LOCALAPPDATA%\Programs\Postkontor\Postkontor.exe" (
  start "" "%LOCALAPPDATA%\Programs\Postkontor\Postkontor.exe"
  exit /b 0
)
echo.
echo   Postkontor wird gestartet ...
echo.
set "NPM=npm"
set "NODE=node"
if exist "C:\Program Files\nodejs\npm.cmd" set "NPM=C:\Program Files\nodejs\npm.cmd"
if exist "C:\Program Files\nodejs\node.exe" set "NODE=C:\Program Files\nodejs\node.exe"
rem Fehlen Programmteile (erster Start oder neue Teile nach einem Update)? Dann nachladen.
"%NODE%" -e "const fs=require('fs'),p=require('./package.json');for(const d of Object.keys(p.dependencies||{}))if(!fs.existsSync('node_modules/'+d+'/package.json'))process.exit(1)" >nul 2>&1
if errorlevel 1 (
  echo   Programmteile werden geladen. Das dauert einen Moment.
  call "%NPM%" install --no-audit --no-fund > installation-protokoll.txt 2>&1
  if errorlevel 1 goto fehler
)
if not exist "node_modules\electron\dist\electron.exe" (
  echo   Das Programmfenster wird geladen, bitte warten ...
  "%NODE%" node_modules\electron\install.js >> installation-protokoll.txt 2>&1
  if errorlevel 1 goto fehler
)
if not exist "node_modules\electron\dist\electron.exe" goto fehler
start "" "node_modules\electron\dist\electron.exe" .
exit /b 0
:fehler
echo.
echo   Fehler beim Laden. Details stehen in installation-protokoll.txt
pause
exit /b 1
