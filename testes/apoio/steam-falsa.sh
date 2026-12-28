#!/bin/bash
# Faz o papel do comando "steam" nos testes: "abre" o jogo por alguns segundos, com a mesma marca que a Steam deixa no processo.
id=${1##*/}
sleep "${MGT_DEMORA:-1.5}"
exec -a reaper python3 -c "import time; time.sleep(${MGT_JOGO:-3.5})" SteamLaunch AppId=$(python3 -c "print($id >> 32)") --
