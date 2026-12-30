; O electron-builder guarda uma cópia inteira do instalador para atualizações automáticas, que este app não faz.
!macro customInstall
  RMDir /r "$LOCALAPPDATA\mystery-game-tournament-updater"
!macroend

; Ao desinstalar, pergunta se apaga também os torneios. O padrão é guardar: o torneio nunca se perde sem a pessoa querer.
; Não pergunta ao atualizar nem no modo silencioso (/S). Nesse modo, só apaga com --delete-app-data.
!ifdef BUILD_UNINSTALLER
  Var apagaDados
!endif
!macro customUnInit
  StrCpy $apagaDados "0"
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/S" $R1
  ${If} ${Errors}
  ${AndIfNot} ${isUpdated}
    MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Apagar também os torneios, os nomes dos jogadores e as escolhas da biblioteca?$\r$\n$\r$\nCom Não, eles ficam guardados para quando você instalar de novo." IDYES apagaTudo IDNO guardaTudo
    apagaTudo:
      StrCpy $apagaDados "1"
    guardaTudo:
  ${EndIf}
!macroend
!macro customUnInstall
  ${If} $apagaDados == "1"
    RMDir /r "$APPDATA\Mystery Game Tournament"
  ${EndIf}
!macroend
