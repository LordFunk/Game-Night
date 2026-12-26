@echo off
title Game Night
cd /d "%~dp0"
if not exist "GameNight-Windows.zip.000" goto missing
if not exist "GameNight-Windows.zip.001" goto missing
if not exist "GameNight-Windows.zip.002" goto missing
echo Putting the three files together. Please wait...
copy /b "GameNight-Windows.zip.000"+"GameNight-Windows.zip.001"+"GameNight-Windows.zip.002" "GameNight-Windows.zip" >nul
if errorlevel 1 goto failed
echo.
echo DONE! There is a new file in this folder: GameNight-Windows
echo.
echo NEXT STEP: right-click GameNight-Windows and choose "Extract All..."
echo.
pause
exit /b 0

:missing
echo.
echo THE THREE GAME FILES ARE NOT HERE.
echo.
echo You probably opened this file inside the downloaded zip.
echo Close this window, right-click the downloaded zip, choose "Extract All..."
echo and open "Join parts" again in the new folder.
echo.
pause
exit /b 1

:failed
echo.
echo THAT DID NOT WORK. Is the disk full? The game needs about 1.5 GB of free space.
echo.
pause
exit /b 1
