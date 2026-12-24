@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Installing components, one moment...
  call npm install --omit=dev
)
node server.js
pause
