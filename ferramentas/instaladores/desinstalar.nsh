; O electron-builder guarda uma cópia inteira do instalador para o atualizador dele, que este app não usa.
!macro customInstall
  RMDir /r "$LOCALAPPDATA\mystery-game-tournament-updater"
!macroend

; Ao desinstalar, pergunta se apaga também os torneios. O padrão é guardar: o torneio nunca se perde sem a pessoa querer.
; Não pergunta ao atualizar nem no modo silencioso (/S). Nesse modo, só apaga com --delete-app-data.
!ifdef BUILD_UNINSTALLER
  Var apagaDados
  ; no idioma do Windows, na ordem: inglês, português, espanhol, japonês e francês
  LangString apagaTorneios 1033 "Also delete the tournaments, player names and library choices?$\r$\n$\r$\nIf you choose No, they are kept for when you install again."
  LangString apagaTorneios 1046 "Apagar também os torneios, os nomes dos jogadores e as escolhas da biblioteca?$\r$\n$\r$\nCom Não, eles ficam guardados para quando você instalar de novo."
  LangString apagaTorneios 3082 "¿Borrar también los torneos, los nombres de los jugadores y las elecciones de la biblioteca?$\r$\n$\r$\nCon No, quedan guardados para cuando vuelvas a instalar."
  LangString apagaTorneios 1041 "大会、プレイヤー名、ライブラリの設定も削除しますか？$\r$\n$\r$\n「いいえ」を選ぶと、次にインストールするときのために残ります。"
  LangString apagaTorneios 1036 "Supprimer aussi les tournois, les noms des joueurs et les choix de la bibliothèque ?$\r$\n$\r$\nAvec Non, ils sont conservés pour une prochaine installation."
!endif
!macro customUnInit
  StrCpy $apagaDados "0"
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/S" $R1
  ${If} ${Errors}
  ${AndIfNot} ${isUpdated}
    MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "$(apagaTorneios)" IDYES apagaTudo IDNO guardaTudo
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
