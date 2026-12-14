!define PLUS_ICON_KEY "Software\Classes\Applications\MarkText Plus.exe\DefaultIcon"

; Explorer uses the Applications ProgID for files assigned through Open With.
!macro customInstall
  WriteRegStr SHELL_CONTEXT "${PLUS_ICON_KEY}" "" "$INSTDIR\resources\icons\md.ico,0"
  System::Call 'shell32::SHChangeNotify(i, i, i, i) v (0x08000000, 0, 0, 0)'
!macroend

!macro customUnInstall
  ${ifNot} ${isUpdated}
    Push $0
    ReadRegStr $0 SHELL_CONTEXT "${PLUS_ICON_KEY}" ""
    ${if} $0 == "$INSTDIR\resources\icons\md.ico,0"
      DeleteRegValue SHELL_CONTEXT "${PLUS_ICON_KEY}" ""
      DeleteRegKey /ifempty SHELL_CONTEXT "${PLUS_ICON_KEY}"
      System::Call 'shell32::SHChangeNotify(i, i, i, i) v (0x08000000, 0, 0, 0)'
    ${endIf}
    Pop $0
  ${endIf}
!macroend
