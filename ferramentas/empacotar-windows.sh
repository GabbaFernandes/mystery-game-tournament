#!/bin/bash
# Monta, no Linux, a versão de Windows que roda sem instalar: dist/mystery-game-tournament-<versão>-windows.zip
# Baixa o Electron oficial na versão do package.json e confere a assinatura do arquivo antes de usar.
set -e
cd "$(dirname "$0")/.."
campo() { sed -n "s/^ *\"$1\": \"\([^\"]*\)\".*/\1/p" package.json | head -1; }
V=$(campo version) EL=$(campo electron)
ARQ=electron-v$EL-win32-x64.zip URL=https://github.com/electron/electron/releases/download/v$EL
C=${XDG_CACHE_HOME:-$HOME/.cache}/mgt-electron; mkdir -p "$C" dist
[ -f "$C/$ARQ" ] || { curl -fL --retry 3 -sS -o "$C/$ARQ.parte" "$URL/$ARQ" && mv "$C/$ARQ.parte" "$C/$ARQ"; }
curl -fsSL "$URL/SHASUMS256.txt" | grep " \*\?$ARQ\$" | tr -d '*' > "$C/$ARQ.sha256"
(cd "$C" && sha256sum -c "$ARQ.sha256") || { rm -f "$C/$ARQ"; echo "O Electron baixado não confere. Rode de novo."; exit 1; }
N="Mystery Game Tournament" T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir "$T/$N"; unzip -q "$C/$ARQ" -d "$T/$N"
rm "$T/$N/resources/default_app.asar"; mv "$T/$N/electron.exe" "$T/$N/$N.exe"
mkdir "$T/$N/resources/app"; cp -r package.json src "$T/$N/resources/app/"
sed 's/$/\r/' ferramentas/windows/LEIA-ME.txt > "$T/$N/LEIA-ME.txt"
sed 's/$/\r/' ferramentas/windows/diagnostico.bat > "$T/$N/diagnostico.bat"
Z=$PWD/dist/mystery-game-tournament-$V-windows.zip; rm -f "$Z"
# nem todo Linux traz o zip; o bsdtar vem no Arch, no CachyOS e no SteamOS
if command -v zip > /dev/null; then (cd "$T" && zip -qr9 "$Z" "$N"); else bsdtar -C "$T" --format zip -cf "$Z" "$N"; fi
echo "Pronto: $Z ($(du -h "$Z" | cut -f1))"; sha256sum "$Z" | cut -d' ' -f1
