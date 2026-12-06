@echo off
setlocal
where winget >nul 2>nul
if errorlevel 1 (
  echo winget unavailable. Install Node.js LTS manually at https://nodejs.org/
  pause
  exit /b 1
)
echo Install Node.js LTS using the Windows Package Manager? [Y/N]
choice /C YN /N
if errorlevel 2 exit /b 0
winget install --id OpenJS.NodeJS.LTS --exact --source winget
if errorlevel 1 (
  echo Installation failed. Visit https://nodejs.org/
  pause
  exit /b 1
)
echo Close this window, then double-click Start.bat.
pause
