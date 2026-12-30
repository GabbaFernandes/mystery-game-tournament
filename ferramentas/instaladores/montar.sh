#!/bin/bash
# Monta os instaladores em dist/. Uso: ferramentas/instaladores/montar.sh [linux] [windows]   (sem nada = o deste sistema)
# VERSAO=0.0.1 muda só o número e quase não comprime: serve para o teste de atualização.
set -e
cd "$(dirname "$0")"
[ -d node_modules/electron-builder ] || npm ci --no-audit --no-fund
B=$PWD/node_modules/electron-builder/cli.js C=$PWD/config.js
cd ../..
[ $# -gt 0 ] || { [ "$OS" = Windows_NT ] && set -- windows || set -- linux; }
for s in "$@"; do a+=("--$s"); done
export CSC_IDENTITY_AUTO_DISCOVERY=false
node "$B" --x64 "${a[@]}" --config "$C" --publish never ${VERSAO:+-c.extraMetadata.version="$VERSAO" -c.compression=store}
# o que sobra da montagem não interessa a ninguém
rm -rf dist/linux-unpacked dist/win-unpacked dist/builder-*.y*ml dist/*.blockmap dist/latest*.yml dist/.icon-*
(cd dist && for f in *.AppImage *-Instalador.exe; do [ ! -f "$f" ] || sha256sum "$f"; done)
