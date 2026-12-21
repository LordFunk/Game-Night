@echo off
rem Puts a "Game Night" shortcut on your desktop and in the Start menu. Keep this folder where it is (for example in C:\Program Files or C:\Games).
set "EXE=%~dp0app\Game Night.exe"
powershell -NoProfile -Command "$s=New-Object -ComObject WScript.Shell; foreach($d in @([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs'))){ $l=$s.CreateShortcut((Join-Path $d 'Game Night.lnk')); $l.TargetPath='%EXE%'; $l.WorkingDirectory='%~dp0app'; $l.Save() }"
echo Done. You can now start Game Night from the desktop or the Start menu.
pause
