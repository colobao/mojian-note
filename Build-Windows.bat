@echo off
setlocal
cd /d "%~dp0"
set "LOG=%~dp0build-windows.log"
set "ELECTRON_RUN_AS_NODE="
set "CSC_IDENTITY_AUTO_DISCOVERY=false"
where node >nul 2>nul
if errorlevel 1 goto no_node
where npm >nul 2>nul
if errorlevel 1 goto no_node
node -e "if(+process.versions.node.split('.')[0]<20)process.exit(1)"
if errorlevel 1 goto no_node
if /i not "%PROCESSOR_ARCHITECTURE%"=="AMD64" if /i not "%PROCESSOR_ARCHITEW6432%"=="AMD64" echo This build targets Windows x64.
echo Installing locked dependencies. Internet is needed on first build.
>"%LOG%" echo LocalNote Pro Windows build
call npm ci --no-audit --no-fund >>"%LOG%" 2>&1
if errorlevel 1 goto failed
echo Testing local notebook functions...
call npm run test:localnote >>"%LOG%" 2>&1
if errorlevel 1 goto failed
echo Building Windows desktop application. See build-windows.log for details.
call npm run dist:localnote >>"%LOG%" 2>&1
if errorlevel 1 goto failed
set "BUILT="
for %%f in ("%~dp0dist\win-unpacked\*.exe") do set "BUILT=%%~ff"
if not defined BUILT goto failed
echo Build complete: %BUILT%
if /i not "%~1"=="/nopause" pause
exit /b 0
:no_node
echo Node.js 20 or newer and npm are required for the first build.
echo Install Node.js LTS from https://nodejs.org/ and reopen this script.
>"%LOG%" echo Node.js or npm not found, or version is below 20.
goto failed
:failed
echo Build failed. Check "%LOG%".
if /i not "%~1"=="/nopause" pause
exit /b 1
