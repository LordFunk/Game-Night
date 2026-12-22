@echo off
rem Joins the downloaded parts into GameNight-Windows.zip
cd /d "%~dp0"
copy /b GameNight-Windows.zip.000 + GameNight-Windows.zip.001 + GameNight-Windows.zip.002 GameNight-Windows.zip
echo Done: GameNight-Windows.zip - unzip it into a NEW folder.
pause
