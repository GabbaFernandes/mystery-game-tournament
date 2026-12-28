#!/bin/bash
# Copia o código deste repositório para a pasta que o atalho da Steam abre. Guarda a versão anterior em app-anterior.
# Uso: ferramentas/instalar.sh [pasta]   (padrão: ~/MysteryGameTournament, que já deve ter a pasta electron/)
set -e
cd "$(dirname "$0")/.."
D=${1:-$HOME/MysteryGameTournament}
[ -x "$D/electron/electron" ] || { echo "Falta o Electron em $D/electron"; exit 1; }
if pgrep -f "^$D/electron/electron $D/app" > /dev/null; then echo "O app está aberto. Feche e rode de novo."; exit 1; fi
rm -rf "$D/app-novo"; mkdir "$D/app-novo"
cp -r package.json src "$D/app-novo/"
cp ferramentas/mgt.py "$D/mgt.py"
if [ -d "$D/app" ]; then rm -rf "$D/app-anterior"; mv "$D/app" "$D/app-anterior"; fi
mv "$D/app-novo" "$D/app"
echo "Instalado em $D/app. Para voltar: apague app e renomeie app-anterior para app."
