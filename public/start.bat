@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Forma
set PORT=4173
set URL=http://127.0.0.1:%PORT%

echo.
echo  Forma - Figure studio
echo  ---------------------
echo  Starting a private page on this computer.
echo  Leave this window open while you use it.
echo  Close the window when you are finished.
echo.

where node >nul 2>&1
if not errorlevel 1 goto :use_node

where python >nul 2>&1
if not errorlevel 1 goto :use_python

where py >nul 2>&1
if not errorlevel 1 goto :use_py

echo  Forma could not start because neither Node.js nor Python is installed.
echo.
echo  Install Node.js, then double-click start.bat again:
echo    1. Open https://nodejs.org
echo    2. Download the installer labeled LTS
echo    3. Run it and accept the defaults
echo    4. Double-click start.bat again
echo.
echo  If you already installed Node.js, restart the computer
echo  and double-click start.bat again.
echo.
pause
exit /b 1

:use_node
echo  Using Node.js.
echo  The first launch may take a minute if it needs to download a helper.
echo.
call :open_soon
npx --yes serve -l %PORT% .
if not errorlevel 1 exit /b 0
echo.
echo  Node.js is installed, but the page server did not stay open.
echo  Trying Python instead...
echo.

:use_python
where python >nul 2>&1
if errorlevel 1 goto :use_py
echo  Using Python.
echo.
call :open_soon
python -m http.server %PORT%
if not errorlevel 1 exit /b 0

:use_py
where py >nul 2>&1
if errorlevel 1 goto :neither
echo  Using Python.
echo.
call :open_soon
py -3 -m http.server %PORT%
if not errorlevel 1 exit /b 0

:neither
echo.
echo  Forma could not start. Install Node.js from https://nodejs.org
echo  or Python from https://www.python.org/downloads/
echo  Then double-click start.bat again.
echo.
pause
exit /b 1

:open_soon
start "" cmd /c "ping -n 3 127.0.0.1 >nul & start "" %URL%"
exit /b 0
