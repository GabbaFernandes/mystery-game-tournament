#!/bin/bash
# Joga torneios em uma versão já marcada e guarda os saves em testes/saves/. Rode uma vez a cada versão lançada.
# Uso: ferramentas/guardar-saves.sh v0.2.0     Precisa do gamescope, como os testes de tela.
set -e
cd "$(dirname "$0")/.."
V=$1; git rev-parse -q --verify "$V^{commit}" > /dev/null || { echo "Diga a versão: $(git tag | tr '\n' ' ')"; exit 1; }
[ ! -e "testes/saves/$V.json" ] || { echo "testes/saves/$V.json já existe. Save guardado não se refaz."; exit 1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
git archive "$V" | tar -x -C "$T"
cp testes/apoio/guarda-save.js testes/apoio/resumo-save.js "$T/testes/apoio/"
echo 'require("../apoio/guarda-save.js");' > "$T/testes/app/guarda-save.js"
export ELECTRON=${ELECTRON:-$PWD/node_modules/electron/dist/electron} MGT_SAVES=$PWD/testes/saves/$V.json
"$T/testes/rodar.sh" guarda-save
[ -s "$MGT_SAVES" ] && echo "Guardado: testes/saves/$V.json"
