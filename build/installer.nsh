; The phones connect to the game over the home Wi-Fi. Windows blocks that unless the program is allowed, and that is where most people got stuck.
; So the installer allows it: only this program, only devices in the same network. The uninstaller takes it away again.
!macro customInstall
  nsExec::Exec 'netsh advfirewall firewall delete rule name=all program="$INSTDIR\Game Night.exe"'
  Pop $0
  nsExec::Exec 'netsh advfirewall firewall add rule name="Game Night" dir=in action=allow program="$INSTDIR\Game Night.exe" protocol=TCP remoteip=localsubnet profile=any enable=yes'
  Pop $0
  ; the only question: icons on the desktop? (a silent installation takes yes). The game itself makes the icon for the songs, see electron/main.js
  StrCpy $1 "Do you want icons on your desktop, for the game and for your songs?"
  ${If} $LANGUAGE == 1031
    StrCpy $1 "Möchtest du Symbole auf dem Desktop, für das Spiel und für deine Songs?"
  ${ElseIf} $LANGUAGE == 1053
    StrCpy $1 "Vill du ha ikoner på skrivbordet, för spelet och för dina låtar?"
  ${EndIf}
  Delete "$DESKTOP\Game Night.lnk"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_TOPMOST|MB_SETFOREGROUND "$1" /SD IDYES IDNO noIcon
    CreateShortCut "$DESKTOP\Game Night.lnk" "$INSTDIR\Game Night.exe" "" "$INSTDIR\Game Night.exe" 0
  noIcon:
  nsExec::Exec '"$SYSDIR\ie4uinit.exe" -show'   ; Windows shows the new picture of the icon at once
  Pop $0
!macroend
!macro customUnInstall
  Delete "$DESKTOP\Game Night.lnk"
  nsExec::Exec 'netsh advfirewall firewall delete rule name=all program="$INSTDIR\Game Night.exe"'
  Pop $0
!macroend
