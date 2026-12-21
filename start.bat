@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Installing components, one moment...
  call npm install
)
set /p HOST_PIN=Choose a host PIN (just press Enter for 2468): 
if "%HOST_PIN%"=="" set HOST_PIN=2468
node server.js
pause
