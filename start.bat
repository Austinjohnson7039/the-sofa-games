@echo off
title The Sofa Games
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo The Sofa Games need Node.js. Install it from https://nodejs.org and try again.
  pause
  exit /b 1
)
start "" http://localhost:4173
node server.js
pause
