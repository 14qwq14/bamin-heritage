@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Please install Node.js 18 or later.
 pause
 exit /b 1
)
set PORT=3030
node server.js --open
if errorlevel 1 pause
