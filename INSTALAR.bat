@echo off
chcp 65001 >nul
title Instalar historia-toon-3d
cd /d "%~dp0"
if not exist "historia-toon-3d\instalar.mjs" (
  echo Primero descomprime el zip entero: clic derecho, Extraer todo. Luego abre INSTALAR.bat dentro de la carpeta.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js. Instalalo con este comando y vuelve a abrir este archivo:
  echo    winget install -e --id OpenJS.NodeJS.LTS
  echo o descargalo de https://nodejs.org
  pause
  exit /b 1
)
node "historia-toon-3d\instalar.mjs"
set R=%errorlevel%
if not defined SIN_PAUSA pause
exit /b %R%
