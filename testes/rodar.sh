#!/bin/bash
# Roda os testes. Uso: testes/rodar.sh [nome ...]   (sem nome = todos)
# Precisa do Electron (npm install, ou ELECTRON=/caminho/electron). Os testes de tela usam o gamescope em modo invisível,
# para não abrir janelas; os de controle só rodam onde houver o controle virtual da Steam.
cd "$(dirname "$0")/.." || exit 1
RAIZ=$PWD; ELECTRON=${ELECTRON:-$RAIZ/node_modules/electron/dist/electron}
# o npm install não traz mais o programa do Electron: ele só baixa no primeiro npm start
if [ ! -x "$ELECTRON" ] && [ -f node_modules/electron/install.js ]; then echo "Baixando o Electron..."; node node_modules/electron/install.js; fi
[ -x "$ELECTRON" ] || ELECTRON=~/MysteryGameTournament/electron/electron
[ -x "$ELECTRON" ] || { echo "Electron não encontrado: rode npm install ou defina ELECTRON"; exit 1; }
export MGT_IDIOMA=${MGT_IDIOMA:-pt-BR} # como se o sistema fosse em português
SAIDA=$(mktemp -d "${TMPDIR:-/tmp}/mgt-testes.XXXXXX"); echo "Fotos e registros: $SAIDA"
pad() { for j in /sys/class/input/js*; do case "$(cat "$j/device/name" 2>/dev/null)" in "Microsoft X-Box 360 pad"*) for e in "$j"/device/event*; do echo "/dev/input/${e##*/}"; return; done;; esac; done; }
um() {
  local n=$1 d=$SAIDA/$1 t0=$SECONDS; mkdir -p "$d/pacotes"
  case $n in *primeira*) V=vazio;; *) V=;; esac
  ELECTRON_RUN_AS_NODE=1 "$ELECTRON" testes/apoio/biblioteca.js "$d/home" "$d/dados" $V || return 1
  env -u LD_PRELOAD timeout 100 gamescope --backend headless -W 1280 -H 800 -- env HOME="$d/home" XDG_CONFIG_HOME="$d/home/.config" \
    MGT_DADOS="$d/dados" MGT_PACOTES="$d/pacotes" MGT_SAIDA="$d" MGT_STEAM="$RAIZ/testes/apoio/steam-falsa.sh" EV="$EV" \
    ${STRACE:+strace -f -e trace=connect -o "$STRACE"} "$ELECTRON" "$RAIZ/testes/app/$n.js" > "$d/tudo.txt" 2>&1
  # o gamescope não repassa o código de saída: vale o que o teste escreveu
  if grep -qE '^[0-9]+ passaram, 0 falharam' "$d/tudo.txt" && ! grep -qE '^(ERRO|não alcancei|não aconteceu)' "$d/tudo.txt"; then echo "✔ $n ($((SECONDS - t0))s): $(grep -m1 passaram "$d/tudo.txt")"
  else echo "✗ $n: veja $d/tudo.txt"; grep -E '^(ERRO|não a|  ✗|[0-9]+ passaram|console:)' "$d/tudo.txt" | cut -c1-240 | head -12; return 1; fi
}
falhas=0
quer() { [ ${#PEDIDOS[@]} -eq 0 ] || [[ " ${PEDIDOS[*]} " == *" $1 "* ]]; }
PEDIDOS=("$@")
for f in testes/unidade/*.js; do n=$(basename "$f" .js); quer "$n" || continue
  if ELECTRON_RUN_AS_NODE=1 "$ELECTRON" "$f" > "$SAIDA/$n.txt" 2>&1; then echo "✔ $n: $(tail -n 1 "$SAIDA/$n.txt")"; else echo "✗ $n"; tail -n 12 "$SAIDA/$n.txt"; falhas=$((falhas + 1)); fi; done
if ! command -v gamescope > /dev/null; then echo "– testes de tela pulados: gamescope não encontrado"; exit $((falhas > 0)); fi
EV=$(pad); fila=(); depois=()
for f in testes/app/*.js; do n=$(basename "$f" .js); quer "$n" || continue; case $n in controle*) depois+=("$n");; *) fila+=("$n");; esac; done
# três por vez: mais que isso deixa as animações lentas e os testes mentem
for n in "${fila[@]}"; do
  while [ "$(jobs -rp | wc -l)" -ge 3 ]; do sleep 0.2; done
  { um "$n" || touch "$SAIDA/$n/falhou"; } &
done
wait
falhas=$((falhas + $(ls "$SAIDA"/*/falhou 2> /dev/null | wc -l)))
# os de controle dividem o mesmo aparelho: um de cada vez, com o PC livre
for n in "${depois[@]}"; do if [ -w "$EV" ]; then um "$n" || falhas=$((falhas + 1)); else echo "– $n pulado: sem controle virtual da Steam"; fi; done
[ $falhas -eq 0 ] && echo "Tudo certo." || echo "$falhas com falha."
exit $((falhas > 0))
