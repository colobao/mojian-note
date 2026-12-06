@echo off
setlocal
cd /d "%~dp0"
set "APPDIR=%~dp0dist\win-unpacked"
rem The exe is named 墨笺.exe. Resolve it by wildcard so this file stays pure
rem ASCII and cannot break under either code page (936 / 65001).
set "APP="
for %%f in ("%APPDIR%\*.exe") do set "APP=%%~ff"
if exist "%APP%" goto launch
call "%~dp0Build-Windows.bat" /nopause
if errorlevel 1 goto failed
:launch
if not exist "%APP%" goto failed
start "" "%APP%" --localnote-library
exit /b 0
:failed
echo Build or launch failed. See build-windows.log and LOCALNOTE-README.md.
pause
exit /b 1
