@echo off
chcp 65001 >nul
set "MGT_SAIDA=%~dp0diagnostico.txt"
echo Mostra como a Steam avisa que um jogo esta aberto. Nada sai deste PC.
echo.
echo Depois de apertar uma tecla, voce tem 90 segundos:
echo   1. abra um jogo pela Steam
echo   2. espere uns 20 segundos e feche
echo.
pause
echo Anotando... deixe esta janela aberta.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$f=$env:MGT_SAIDA; Set-Content $f ('Windows '+[Environment]::OSVersion.Version) -Encoding UTF8; $fim=(Get-Date).AddSeconds(90); $antes=''; while((Get-Date) -lt $fim){ $r=(Get-ItemProperty 'HKCU:\Software\Valve\Steam' -ErrorAction SilentlyContinue).RunningAppID; $o=(Get-CimInstance Win32_Process -Filter \"Name like 'gameoverlayui%%'\" | ForEach-Object { [regex]::Matches($_.CommandLine,'-(gameid|pid|steampid) \d+').Value -join ' ' }) -join ' ; '; $l='RunningAppID='+$r+' | overlay: '+$o; if($l -ne $antes){ Add-Content $f ((Get-Date -Format 'HH:mm:ss')+' '+$l) -Encoding UTF8; $antes=$l }; Start-Sleep -Milliseconds 700 }"
echo.
echo Pronto. O resultado esta em diagnostico.txt, nesta pasta.
pause
