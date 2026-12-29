@echo off
chcp 65001 >nul
title Kişisel Asistan — Planlayıcı & Takip
cd /d "%~dp0"

echo ========================================================
echo   Kişisel Asistan başlatılıyor...
echo   Tarayıcı otomatik açılacak: http://localhost:5173
echo   Kapatmak için bu pencereyi kapatabilirsiniz.
echo ========================================================
echo.

if not exist "node_modules" (
  echo Bağımlılıklar kuruluyor...
  call npm.cmd install
)

node scripts\sync-gitar-okulum.mjs >nul 2>&1
start "" cmd /c "timeout /t 2 >nul && start http://localhost:5173"
call npm.cmd run dev
