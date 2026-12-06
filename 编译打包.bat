@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === build ===
call npm run build
if errorlevel 1 goto err
echo === package ===
call npm run dist:localnote
if errorlevel 1 goto err
echo.
echo === DONE ===
dir /b dist\win-unpacked\*.exe
pause
exit /b 0
:err
echo.
echo === FAILED: see the output above ===
pause
exit /b 1
